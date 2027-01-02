/**
 * E-mail transacional da HENIZA EDUCA via Resend (já usado para
 * código de acesso e cartão recusado). Nunca lança: confirmação que
 * falha não desfaz o cadastro gravado — quem chama diz isso na tela.
 * Sem RESEND_API_KEY configurada, devolve false honestamente.
 */
export async function sendEducaEmail(input: {
  email: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !input.email) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EDUCA_FROM_EMAIL || 'HENIZA EDUCA <educa@heniza.com>',
        reply_to: 'contato@heniza.com',
        to: [input.email],
        subject: input.subject,
        text: input.text,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Texto da confirmação do banco de desejo: confirma, não promete. */
export function wishConfirmationEmail(name: string, themeTitle: string): { subject: string; text: string } {
  const first = name.trim().split(/\s+/)[0] || 'Olá';
  return {
    subject: `HENIZA EDUCA — seu voto no banco de desejo foi recebido: ${themeTitle}`,
    text:
      `Olá, ${first}!\n\n` +
      `Recebemos seu voto no banco de desejo da HENIZA EDUCA para o tema:\n` +
      `“${themeTitle}”\n\n` +
      `Seu cadastro ficou guardado com este e-mail e o WhatsApp que você informou. ` +
      `Este e-mail é a confirmação de que o voto chegou.\n\n` +
      `Importante, sem promessa: voto não é matrícula nem compra, e não vira curso sozinho. ` +
      `Um tema só vira formação se houver demanda de verdade, revisão de profissional da área ` +
      `e decisão da HENIZA. Se isso acontecer, avisamos você por este e-mail.\n\n` +
      `Enquanto isso, veja os cursos que já existem em https://educa.heniza.com/cursos\n\n` +
      `Dúvidas: contato@heniza.com\n\nHENIZA EDUCA`,
  };
}

/** Texto da confirmação do sinal do Radar, no idioma original. */
export function radarConfirmationEmail(
  name: string,
  title: string,
  language: string,
): { subject: string; text: string } {
  const first = name.trim().split(/\s+/)[0] || 'Olá';
  if (language === 'es') {
    return {
      subject: `HENIZA EDUCA — tu señal fue recibida: ${title}`,
      text:
        `Hola, ${first}:\n\nRecibimos tu señal en el Radar HENIZA:\n“${title}”\n\n` +
        `Quedó guardada en privado, en tu idioma original. Este correo confirma que llegó.\n\n` +
        `Sin promesas: una señal no es demanda comprobada, no se convierte en curso por sí sola ` +
        `y no promete empleo. Entra para investigación; si avanza, te avisamos por este correo.\n\n` +
        `Dudas: contato@heniza.com\n\nHENIZA EDUCA`,
    };
  }
  if (language === 'en') {
    return {
      subject: `HENIZA EDUCA — your signal was received: ${title}`,
      text:
        `Hello, ${first}!\n\nWe received your signal on the HENIZA Radar:\n“${title}”\n\n` +
        `It was saved privately, in your original language. This email confirms it arrived.\n\n` +
        `No promises: a signal is not proven demand, does not become a course by itself ` +
        `and does not promise a job. It enters investigation; if it moves forward, we will ` +
        `let you know at this email.\n\nQuestions: contato@heniza.com\n\nHENIZA EDUCA`,
    };
  }
  return {
    subject: `HENIZA EDUCA — seu sinal foi recebido: ${title}`,
    text:
      `Olá, ${first}!\n\nRecebemos seu sinal no Radar HENIZA:\n“${title}”\n\n` +
      `Ele ficou guardado em privado, no idioma original. Este e-mail confirma que chegou.\n\n` +
      `Sem promessa: sinal não é demanda comprovada, não vira curso sozinho e não promete ` +
      `emprego. Ele entra para investigação; se avançar, avisamos você por este e-mail.\n\n` +
      `Dúvidas: contato@heniza.com\n\nHENIZA EDUCA`,
  };
}

/** Aviso único quando o tema votado fica disponível. Sem spam. */
export function wishAvailableEmail(name: string, themeTitle: string): { subject: string; text: string } {
  const first = name.trim().split(/\s+/)[0] || 'Olá';
  return {
    subject: `HENIZA EDUCA — o tema que você votou ficou disponível: ${themeTitle}`,
    text:
      `Olá, ${first}!\n\n` +
      `Você votou no banco de desejo da HENIZA EDUCA para o tema:\n“${themeTitle}”\n\n` +
      `Ele ficou disponível. Veja as condições, o conteúdo e como entrar em ` +
      `https://educa.heniza.com/cursos\n\n` +
      `Este é um aviso único, enviado porque você autorizou a HENIZA a avisar sobre este tema. ` +
      `Não é cobrança e nada foi comprado no seu nome.\n\n` +
      `Dúvidas: contato@heniza.com\n\nHENIZA EDUCA`,
  };
}
