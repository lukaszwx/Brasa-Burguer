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
  const email = process.env.BRASA_ADMIN_EMAIL?.trim().toLowerCase();
  // Configuração exclusivamente de servidor. Sem ambos os valores, não há acesso de proprietário.
  return Boolean(uid && email && conta.uid === uid && conta.email?.toLowerCase() === email);
}

export function administradorFirebase(conta: IdentidadeAdmin): boolean {
  return conta.email_verified === true && papelAdministrativo(conta);
}
