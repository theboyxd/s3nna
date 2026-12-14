// Contatos da S3nna Hub: o dono ainda vai passar. Com o número preenchido, o diagnóstico abre o WhatsApp comercial
// já com as respostas; sem número, o botão fica desligado e a página avisa.
export const CONTACT = {
  whatsapp: '',   // ex.: '5551999999999'
  email: '',      // ex.: 'contato@s3nna.com'
  instagram: '',  // ex.: 's3nnahub'
};

export function waLink(text) {
  const n = CONTACT.whatsapp.replace(/\D/g, '');
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : '';
}
