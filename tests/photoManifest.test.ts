import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { caseContainsPhotoId } from '../api/_lib/photoManifest.js';

const snapshot = {
  stages: {
    entrada: {
      photoSlots: [
        { slotId: 'ent_diagonal-frente-esquerda', photoId: 'OS-1_entrada_ent_diagonal-frente-esquerda' },
      ],
    },
    saida: {
      photoSlots: [
        { slotId: 'sai_hodometro', photoId: 'OS-1_saida_sai_hodometro' },
      ],
    },
  },
};

test('aceita evidência declarada na etapa e no slot corretos', () => {
  assert.equal(
    caseContainsPhotoId(snapshot, 'OS-1_entrada_ent_diagonal-frente-esquerda', 'entrada', 'ent_diagonal-frente-esquerda'),
    true
  );
});

test('rejeita evidência de outra etapa quando a etapa esperada é informada', () => {
  assert.equal(
    caseContainsPhotoId(snapshot, 'OS-1_saida_sai_hodometro', 'entrada', 'sai_hodometro'),
    false
  );
});

test('rejeita slot divergente mesmo quando o identificador da foto existe', () => {
  assert.equal(
    caseContainsPhotoId(snapshot, 'OS-1_entrada_ent_diagonal-frente-esquerda', 'entrada', 'ent_hodometro'),
    false
  );
});

test('permite procurar a evidência em qualquer etapa quando a etapa não é informada', () => {
  assert.equal(caseContainsPhotoId(snapshot, 'OS-1_saida_sai_hodometro'), true);
});

test('rejeita identificador vazio e manifestos malformados', () => {
  assert.equal(caseContainsPhotoId(snapshot, ''), false);
  assert.equal(caseContainsPhotoId({ stages: [] }, 'photo-1'), false);
  assert.equal(caseContainsPhotoId(null, 'photo-1'), false);
});
