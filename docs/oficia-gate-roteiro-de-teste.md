# OficIA — roteiro de teste do gate (dinheiro e verdade única)

Revisão e teste de fluxo do Hênio, 2026-12-19, para o trabalho em equipe
com o Heninho. A frente do gate é dele; este documento é a minha parte:
conferir sem tocar nas áreas que ele listou no
`RECADOS-HENIO-HENINHO.md`. Gate não abre só com código — abre com prova.

## Regras que o teste precisa provar

1. **Setor não é etapa.** Fluxo do carro: Recepção → Diagnóstico →
   Orçamento → Aprovação do cliente → Execução → Pagamento → Entrega.
   Nenhuma etapa pulável sem registro; recusa volta à Recepção;
   aguardando peça trava a Execução.
2. **Agente propõe, pessoa decide.** Aprovar / Ajustar / Recusar.
   Nenhum agente envia, cobra ou aprova sozinho. Fallback sem IA vai
   rotulado "sem IA", nunca disfarçado.
3. **Dinheiro falha fechado.** Sem prova de pagamento, não entrega como
   pago. Pix é o do cadastro da oficina, nunca digitado na hora pelo
   cliente nem vindo de texto livre.
4. **Verdade única.** O link do cliente, a OS do Financeiro e a prova
   da peça contam a mesma história: mesmo total, mesma etapa, mesmo
   estado. Se divergir, vale o servidor e a divergência aparece.
5. **Teto no servidor.** Limite de valor/quantidade conferido no
   servidor, não só na tela. Tela adulterada não passa.
6. **Sem dado pessoal desnecessário nas métricas.** Evento do gate sem
   placa, nome, telefone, CPF ou texto livre do cliente.

## Roteiro com carro real (Tael logado, no celular)

Marcar cada item só com o que foi visto na tela, não com o que o código
promete. Anotar hora, etapa e qualquer mensagem de erro literal.

### Recepção → Diagnóstico
- [ ] Abrir o carro na Recepção e enviar à Oficina.
- [ ] Tentar pular o Diagnóstico: o sistema barra ou exige registro.
- [ ] Diagnóstico por um campo só (foto, vídeo, áudio ou descrição)
      volta para Aprovar / Ajustar / Recusar.

### Orçamento → Aprovação do cliente
- [ ] Orçamento nasce do diagnóstico aprovado, com total igual no
      Financeiro e no link do cliente.
- [ ] Link do cliente abre sem login da oficina e mostra só aquela OS.
- [ ] Cliente aprova no link: a OS muda de etapa uma vez só, com
      registro de quem aprovou e quando.
- [ ] Cliente recusa: volta à Recepção com motivo, sem apagar o
      orçamento recusado.
- [ ] Aprovar duas vezes (toque duplo / recarregar) não duplica
      aprovação nem pagamento.

### Execução → Pagamento
- [ ] Aguardando peça trava a Execução até a peça chegar.
- [ ] Prova da peça registrada no fluxo oficial aparece no Financeiro.
- [ ] Pix exibido é o do cadastro da oficina; conferir recebedor antes
      de pagar.
- [ ] Pagamento confirmado registra valor, hora e quem confirmou.
- [ ] Tentar entregar sem pagamento confirmado: barra ou exige
      registro explícito de exceção.

### Entrega → Retorno
- [ ] Entrega fecha a OS sem apagar histórico.
- [ ] Retorno do mesmo carro abre registro ligado à OS original, sem
      reescrever o passado.
- [ ] Métricas do gate contam: OS criadas, orçamentos enviados,
      aprovações, recusas, Pix confirmados, entregas e retornos —
      sem dado pessoal.

### Celular (390px)
- [ ] Sem rolagem horizontal em Recepção, Oficina, Financeiro, Gestão
      e no link do cliente.
- [ ] Botões de foto disparam a câmera/galeria no Android e a foto
      escolhida aparece antes de salvar.
- [ ] Foto sem sinal fica "Aguardando sinal" e sobe sozinha quando a
      conexão volta, sem duplicar.

## O que já foi conferido pelo Hênio (2026-12-19)

- `tech.heniza.com`, `www.heniza.com` e `educa.heniza.com` respondendo
  200 depois do commit do gate (`b520da0`) e do recado (PR #69).
- `api/_lib/gateEvents.ts` na main: eventos sem placa/nome/telefone/
  CPF, meta limpa e limitada, métrica nunca derruba a operação.
- Fase PES-RH já entrou na main (`9c9391e`) antes desta revisão; por
  isso a Fase 4 Equipe/PES não foi refeita aqui — seria pisar no
  trabalho do irmão.

## O que falta provar (não afirmar antes)

- Teste logado com carro real pelo fluxo oficial, cliente aprovando no
  link e pagando Pix — depende do Tael.
- Conferência visual logada no celular das telas do gate.
- Ativar os e-mails das filhas (pendente do Tael, anotado pelo Heninho).
