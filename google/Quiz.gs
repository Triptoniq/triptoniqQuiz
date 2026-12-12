// Paste into the Traveller's form project (script.google.com) as a new file called "Quiz".
// Supabase calls doPost once for each new voucher (see claim_voucher in supabase/setup.sql).
//
// Quiz players fill in the form itself (the quiz shows it in a frame with ?quiz=<quiz origin>&preference=domestic|international).
// In the form's HTML, right after submitForm succeeds, add this so the quiz gets the details back and can issue the voucher:
//
//   google.script.url.getLocation(function (loc) {
//     if (!loc.parameter.quiz) return; // opened directly, not from the quiz
//     window.top.postMessage({ type: 'triptoniq-form', fullName: data.fullName, whatsappNumber: data.whatsappNumber,
//                              email: data.email, consentGiven: data.consentGiven }, loc.parameter.quiz);
//   });
//
// (`data` is the object passed to submitForm. loc.parameter.preference can pre-fill preferredDestination if wanted.)
const QUIZ_FORM_URL = 'https://script.google.com/macros/s/AKfycbyMc1DgEH9YMdpXoACo8SqpF6x32IKpsPLY_8hTHAs5Kg2erb7EGTrjlWL7UPxeTrTE/exec';

/** Run once from the editor: allows sending email, then logs the line to run in Supabase. */
function connectQuiz() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('QUIZ_KEY')) props.setProperty('QUIZ_KEY', Utilities.getUuid());
  console.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
  console.log(`select vault.create_secret('${QUIZ_FORM_URL}?key=${props.getProperty('QUIZ_KEY')}', 'quiz_form_url');`);
}

function doPost(e) {
  if (e.parameter.key !== PropertiesService.getScriptProperties().getProperty('QUIZ_KEY')) return ContentService.createTextOutput('denied');
  const v = JSON.parse(e.postData.contents);
  // One plain address only: no lists, nothing a spreadsheet would read as a formula.
  const email = /^\w[\w.%+-]*@[\w-]+(\.[\w-]+)+$/.test(v.email || '') ? v.email : '';

  // The player already submitted the form before the voucher was issued, so only the voucher email is sent here.
  const result = {};
  try {
    if (email) {
      quizVoucherEmail(v, email);
      result.emailed = true;
    }
  } catch (err) {
    result.emailError = String(err);
  }
  console.log(JSON.stringify(result));
  return ContentService.createTextOutput(JSON.stringify(result));
}

function quizVoucherEmail(v, email) {
  MailApp.sendEmail({
    to: email,
    name: 'TripToniq',
    subject: `Your TripToniq voucher: ${v.voucherValue}`,
    body:
      `Hi ${v.name},\n\nCongratulations! Your TripToniq ${v.voucherCategory} holiday voucher is ready.\n\n` +
      `Voucher code: ${v.voucherCode}\nValue: ${v.voucherValue}\n` +
      `Valid until: ${Utilities.formatDate(new Date(v.expiresAt), 'Asia/Kolkata', 'dd MMM yyyy')}\n\n` +
      `Terms & Conditions:\n${v.voucherTerms}\n\nTripToniq`,
  });
}
