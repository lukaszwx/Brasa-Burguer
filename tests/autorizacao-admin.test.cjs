const test = require('node:test');
const assert = require('node:assert/strict');
const {papelAdministrativo, administradorFirebase} = require('../lib/papel-admin.ts');

test('autorização de proprietário por UID e e-mail verificados, sem alterar claims', () => {
  const anteriores = [process.env.BRASA_ADMIN_UID, process.env.BRASA_ADMIN_EMAIL];
  try {
    process.env.BRASA_ADMIN_UID = 'uid-teste-proprietario';
    process.env.BRASA_ADMIN_EMAIL = 'dono@example.test';
    const dono = {uid:'uid-teste-proprietario', email:'dono@example.test', email_verified:true};
    assert.equal(administradorFirebase(dono), true);
    assert.equal(administradorFirebase({...dono, email_verified:false}), false);
    assert.equal(administradorFirebase({...dono, email_verified:undefined}), false);
    assert.equal(administradorFirebase({...dono, uid:'uid-outra-conta'}), false);
    assert.equal(administradorFirebase({...dono, email:'outra@example.test'}), false);
    assert.equal(administradorFirebase({...dono, email:'DONO@example.test'}), true);
    assert.equal(administradorFirebase({admin:true, email_verified:true}), true);
    assert.equal(administradorFirebase({admin:true, email_verified:false}), false);
    assert.equal(administradorFirebase({admin:'true', email_verified:true}), false);
    assert.equal(papelAdministrativo({...dono, email_verified:false}), true); // Elegível só para solicitação de recuperação.
    delete process.env.BRASA_ADMIN_EMAIL;
    assert.equal(administradorFirebase(dono), false);
    process.env.BRASA_ADMIN_EMAIL = 'dono@example.test';
    delete process.env.BRASA_ADMIN_UID;
    assert.equal(administradorFirebase(dono), false);
    assert.equal(administradorFirebase({email_verified:true}), false);
  } finally {
    for (const [i, chave] of ['BRASA_ADMIN_UID','BRASA_ADMIN_EMAIL'].entries()) {
      if (anteriores[i] === undefined) delete process.env[chave];
      else process.env[chave] = anteriores[i];
    }
  }
});
