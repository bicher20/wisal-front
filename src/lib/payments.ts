/**
 * Paiement par carte (CMI) commun à tout le site : l'API renvoie un formulaire signé (champs + hash) que le navigateur
 * poste vers la page de paiement sécurisée de la banque. Le retour se fait sur /paiement/ok ou /paiement/echec,
 * qui relisent le statut réel auprès de l'API.
 */
export type PaymentForm = { action: string; method?: 'POST'; fields: Record<string, string> };
export type PaymentStart = { reference: string; form: PaymentForm };

export function submitPaymentForm(form: PaymentForm) {
  const f = document.createElement('form');
  f.method = 'POST';
  f.action = form.action;
  f.style.display = 'none';
  for (const [name, value] of Object.entries(form.fields)) {
    const i = document.createElement('input');
    i.type = 'hidden';
    i.name = name;
    i.value = value;
    f.appendChild(i);
  }
  document.body.appendChild(f);
  f.submit();
}
