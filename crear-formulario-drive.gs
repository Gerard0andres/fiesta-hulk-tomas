/**
 * Ejecutar en Google Apps Script con la cuenta dueña de la invitación.
 * Crea el formulario y enlaza sus respuestas a una hoja de cálculo privada.
 */
function crearFormularioCumpleanos() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const settings = PropertiesService.getScriptProperties();
    const storedForm = settings.getProperty('tomasFormId');
    const name = 'Confirmación de asistencia · Cumpleaños de Tomás Ignacio';
    if (!storedForm) {
      const draft = FormApp.create(name, false);
      draft.setDescription('Confirma tu asistencia al cumpleaños de Tomás Ignacio.')
        .setCollectEmail(false).setLimitOneResponsePerUser(false)
        .setPublishingSummary(false)
        .setConfirmationMessage('¡Gracias por responder! Tomás y su familia.');
      draft.addTextItem().setTitle('Nombres').setRequired(true);
      draft.addTextItem().setTitle('Apellidos').setRequired(true);
      const attendance = draft.addMultipleChoiceItem().setTitle('¿Podrás venir?').setRequired(true);
      const guests = draft.addPageBreakItem().setTitle('Acompañantes');
      attendance.setChoices([
        attendance.createChoice('Sí, allí estaré', guests),
        attendance.createChoice('No podré asistir', FormApp.PageNavigationType.SUBMIT)
      ]);
      const validation = FormApp.createTextValidation().requireTextMatchesPattern('^[0-9]+$')
        .setHelpText('Escribe 0 si vienes sin acompañantes.').build();
      draft.addTextItem().setTitle('Cantidad de acompañantes').setValidation(validation).setRequired(true);
      settings.setProperty('tomasFormId', draft.getId());
    }
    const form = FormApp.openById(settings.getProperty('tomasFormId'));
    let sheetId = form.getDestinationId() || settings.getProperty('tomasSheetId');
    if (!sheetId) {
      sheetId = SpreadsheetApp.create('Respuestas · Cumpleaños de Tomás Ignacio').getId();
      settings.setProperty('tomasSheetId', sheetId);
    }
    if (!form.getDestinationId()) form.setDestination(FormApp.DestinationType.SPREADSHEET, sheetId);
    Logger.log('Formulario para editar, publicar y compartir: ' + form.getEditUrl());
    Logger.log('URL de respuestas para evento.json: ' + form.getPublishedUrl());
    Logger.log('Hoja privada de confirmaciones: ' + SpreadsheetApp.openById(sheetId).getUrl());
  } finally {
    lock.releaseLock();
  }
}
