const test = require('node:test');
const assert = require('node:assert/strict');
const {papelAdministrativo, administradorFirebase} = require('../lib/papel-admin.ts');

test('somente o UID de proprietário autenticado e verificado ou um admin autorizado', () => {
  const anterior = process.env.BRASA_ADMIN_UID;
  try {
    process.env.BRASA_ADMIN_UID = 'uid-teste-proprietario';
    const dono = {uid:'uid-teste-proprietario', email:'dono@example.test', email_verified:true};
    assert.equal(administradorFirebase(dono), true);
    assert.equal(administradorFirebase({...dono, email:'novo@example.test'}), true);
    assert.equal(administradorFirebase({...dono, email_verified:false}), false);
    assert.equal(administradorFirebase({...dono, email_verified:undefined}), false);
    assert.equal(administradorFirebase({...dono, uid:'uid-outra-conta'}), false);
    assert.equal(administradorFirebase({...dono, uid:undefined}), false);
    assert.equal(administradorFirebase({admin:true, email_verified:true}), true);
    assert.equal(administradorFirebase({admin:true, email_verified:false}), false);
    assert.equal(administradorFirebase({admin:'true', email_verified:true}), false);
    assert.equal(papelAdministrativo({...dono, email_verified:false}), true); // Apenas elegibilidade para recuperação.
    process.env.BRASA_ADMIN_UID = '  ';
    assert.equal(administradorFirebase(dono), false);
    delete process.env.BRASA_ADMIN_UID;
    assert.equal(administradorFirebase(dono), false);
    assert.equal(administradorFirebase({email_verified:true}), false);
  } finally {
    if (anterior === undefined) delete process.env.BRASA_ADMIN_UID;
    else process.env.BRASA_ADMIN_UID = anterior;
  }
});
