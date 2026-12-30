/**
 * The address readers write to, shown on the About page (FR4.1). The contact form's messages go to the
 * same one: change it in supabase/functions/_shared/contactHandler.ts too (US-1013). The deploy job refuses to release a site with a placeholder address (FR4.3).
 */
export const CONTACT_EMAIL = 'torgny-magasin@auctum.se';

/**
 * The company behind Torgny (US-1007 NFR1), for the contact section and the privacy policy. A change
 * here also changes the policy's published text: follow the steps in src/domain/privacyPolicy.ts.
 */
export const COMPANY = {
  sv: 'Auctum Solutions AB, org.nr 556486-3206, Spinnerivägen 1, #5029, 448 50 Tollered',
  en: 'Auctum Solutions AB, company registration number 556486-3206, Spinnerivägen 1, #5029, SE-448 50 Tollered, Sweden',
};
