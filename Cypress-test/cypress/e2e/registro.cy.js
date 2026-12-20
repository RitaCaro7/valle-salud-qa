
describe('Valle Salud - Registro de usuarios', () => {

  it('CP001 - Verificar acceso al portal', () => {
    cy.visit('/');
  });

  it('CP002 - Crear una cuenta e iniciar sesión', () => {
    const username = `qa${Date.now()}${Cypress._.random(100, 999)}`;
    const email = `${username}@example.com`;
    const password = 'Qa4';

    cy.visit('/');
    cy.contains('button', 'Inicio de sesión').click();
    cy.get('dialog.account-modal').within(() => {
      cy.contains('button', 'Crear una cuenta').click();

      cy.get('[name="name"]').type('Usuario');
      cy.get('[name="surname"]').type('Prueba');
      cy.get('[name="username"]').type(username);
      cy.get('[name="password"]').type(password);
      cy.get('[name="email"]').type(email);
      cy.get('[name="country"]').type('Chile');
      cy.get('[name="identificationNumber"]').type(`QA-${username}`);
      cy.get('[name="age"]').type('32');
      cy.get('[name="dependents"]').clear().type('0');
      cy.get('[name="phone"]').type('+56912345678');
      cy.contains('button', 'Registrarme').click();

      cy.contains('[role="status"]', 'Cuenta creada. Inicia sesión').should('be.visible');
      cy.get('[name="identifier"]').should('have.value', username);
      cy.get('[name="password"]').type(password);
      cy.contains('button', 'Iniciar sesión').click();

      cy.contains('[role="status"]', 'Sesión iniciada.').should('be.visible');
      cy.contains('Hola,').should('be.visible');
      cy.contains('strong', username).should('be.visible');
    });
  });

});
