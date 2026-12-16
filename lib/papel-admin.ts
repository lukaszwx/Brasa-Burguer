// A identidade vem exclusivamente do token Firebase validado ou do UserRecord do Admin SDK.
type IdentidadeAdmin = {
  admin?: unknown;
  uid?: string;
  email?: string;
  email_verified?: boolean;
};

export function papelAdministrativo(conta: IdentidadeAdmin): boolean {
  if (conta.admin === true) return true;
  const uid = process.env.BRASA_ADMIN_UID?.trim();
  // O UID é a identidade estável atribuída pelo Firebase, não um e-mail editável.
  // Nunca aceitar um UID recebido diretamente do formulário.
  return Boolean(uid && conta.uid === uid);
}

export function administradorFirebase(conta: IdentidadeAdmin): boolean {
  return conta.email_verified === true && papelAdministrativo(conta);
}
