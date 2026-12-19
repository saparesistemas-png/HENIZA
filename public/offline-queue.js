/* HENIZA — fila offline própria (código original da casa).
   Registro com foto tirado sem sinal fica guardado no aparelho (IndexedDB),
   com estado visível, e sobe sozinho quando a conexão volta.
   Cada item carrega um id gerado no aparelho: reenviar o mesmo item
   nunca duplica o registro no servidor (upsert/idempotência por id). */
(function () {
  'use strict';
  var DB_NAME = 'heniza-offline-v1';
  var STORE = 'queue';
  var listeners = [];
  var flushing = false;

  function openDb() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function tx(mode, fn) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORE, mode);
        var store = t.objectStore(STORE);
        var out;
        try { out = fn(store); } catch (e) { reject(e); return; }
        t.oncomplete = function () { db.close(); resolve(out && out._value); };
        t.onerror = function () { db.close(); reject(t.error); };
      });
    });
  }
  function reqValue(req) {
    var box = { _value: undefined };
    req.onsuccess = function () { box._value = req.result; };
    return box;
  }
  function emit(items) {
    listeners.slice().forEach(function (cb) { try { cb(items); } catch (e) { /* */ } });
  }
  function list() {
    return tx('readonly', function (store) { return reqValue(store.getAll()); })
      .then(function (items) {
        return (items || []).sort(function (a, b) { return a.createdAt - b.createdAt; });
      });
  }
  function notify() { return list().then(emit); }

  function newId(prefix) {
    var rand = (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    return (prefix || 'off') + '-' + rand;
  }

  /* item: { id, kind, label, url, body (objeto JSON), photoCount } */
  function enqueue(item) {
    var record = {
      id: item.id || newId('off'),
      kind: item.kind || 'registro',
      label: item.label || 'Registro com foto',
      url: item.url,
      body: item.body,
      photoCount: item.photoCount || 0,
      createdAt: Date.now(),
      attempts: 0,
      status: 'aguardando-sinal',
      lastError: ''
    };
    return tx('readwrite', function (store) { store.put(record); })
      .then(notify)
      .then(function () { return record; });
  }
  function remove(id) {
    return tx('readwrite', function (store) { store.delete(id); }).then(notify);
  }
  function update(record) {
    return tx('readwrite', function (store) { store.put(record); }).then(notify);
  }

  /* Envia a fila em ordem. headersFn() devolve headers frescos (login atual).
     onSent(item, data) é chamado a cada item que sobe.
     Sem sinal / erro de rede: item fica aguardando. 401/403: fica aguardando
     login. Outro 4xx: fica marcado como erro para a pessoa ver, sem loop. */
  function flush(opts) {
    opts = opts || {};
    if (flushing) return Promise.resolve({ sent: 0, pending: -1 });
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return list().then(function (items) { return { sent: 0, pending: items.length }; });
    }
    flushing = true;
    var sent = 0;
    function step() {
      return list().then(function (items) {
        var item = items.filter(function (i) { return i.status !== 'erro'; })[0];
        if (!item) return { sent: sent, pending: items.length };
        var headers = { 'Content-Type': 'application/json' };
        if (opts.headersFn) {
          var extra = opts.headersFn(item) || {};
          Object.keys(extra).forEach(function (k) { headers[k] = extra[k]; });
        }
        return fetch(item.url, {
          method: 'POST',
          headers: headers,
          body: JSON.stringify(item.body)
        }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (data) {
            if (r.ok) {
              sent++;
              return remove(item.id).then(function () {
                if (opts.onSent) { try { opts.onSent(item, data); } catch (e) { /* */ } }
                return step();
              });
            }
            item.attempts++;
            item.lastError = (data && data.error) || ('Erro ' + r.status);
            if (r.status === 401 || r.status === 403) item.status = 'aguardando-login';
            else if (r.status >= 400 && r.status < 500) item.status = 'erro';
            else item.status = 'aguardando-sinal';
            return update(item).then(function () {
              return list().then(function (rest) { return { sent: sent, pending: rest.length }; });
            });
          });
        }).catch(function () {
          item.attempts++;
          item.status = 'aguardando-sinal';
          item.lastError = 'Sem conexão';
          return update(item).then(function () {
            return list().then(function (rest) { return { sent: sent, pending: rest.length }; });
          });
        });
      });
    }
    return step().then(function (result) {
      flushing = false;
      return result;
    }, function (err) {
      flushing = false;
      throw err;
    });
  }

  /* Liga o envio automático: quando o sinal volta e de tempos em tempos. */
  function autoFlush(opts) {
    var run = function () { flush(opts).catch(function () { /* fila fica guardada */ }); };
    window.addEventListener('online', run);
    setInterval(run, 45000);
    run();
    return run;
  }

  window.HenizaOfflineQueue = {
    enqueue: enqueue,
    list: list,
    remove: remove,
    flush: flush,
    autoFlush: autoFlush,
    newId: newId,
    onChange: function (cb) {
      listeners.push(cb);
      list().then(cb).catch(function () { cb([]); });
      return function () { listeners = listeners.filter(function (l) { return l !== cb; }); };
    }
  };
})();
