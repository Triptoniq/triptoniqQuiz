// Paste into the Traveller's form project (script.google.com) as a new file called "Quiz".
// Supabase calls doPost once for each new voucher (see claim_voucher in supabase/setup.sql).
//
// Quiz players fill in the form itself (the quiz shows it in a frame after the results).
// In the form's HTML, add this as the first line of showThankYou so the quiz can move on to its thank-you screen:
//
//   if (window.parent !== window) window.parent.postMessage({ type: 'triptoniq-form', memberId: memberId }, '*');
//
// (Only the Member ID is sent, and the quiz accepts the message from googleusercontent.com pages only.)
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

  // The email and the form record are separate, so one failing doesn't stop the other.
  const result = {};
  try {
    if (email) {
      quizVoucherEmail(v, email);
      result.emailed = true;
    }
  } catch (err) {
    result.emailError = String(err);
  }
  try {
    result.form = quizSaveToForm(v, email);
  } catch (err) {
    result.formError = String(err);
  }
  console.log(JSON.stringify(result));
  return ContentService.createTextOutput(JSON.stringify(result));
}

/** Uses the form's own submitForm, so quiz players get a Member ID like everyone else. */
function quizSaveToForm(v, email) {
  const digits = v.mobile.replace(/\D/g, '');
  const data = {
    fullName: v.name.replace(/[^A-Za-z\s]/g, '').trim() || 'Quiz player', // the form only accepts letters
    whatsappNumber: '+' + (digits.length === 10 ? '91' + digits : digits),
    email: email,
    preferredDestination: '',
    interestedIn: '',
    communicationMode: '',
    consentGiven: v.marketingConsent === true,
  };
  let res;
  for (let i = 0; i < 5; i++) {
    res = submitForm(data);
    if (!res.busy) break;
    Utilities.sleep(1000 + Math.random() * 3000);
  }
  return res;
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
