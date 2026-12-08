/**
 * Frontend-configurable exhibition & artist settings.
 * Structured to mirror the Supabase `site_settings` table so backend data
 * can replace these defaults seamlessly without UI changes.
 *
 * Replace empty strings below (or edit from /admin/dashboard) once confirmed.
 */
export const defaultSiteSettings = {
  artist_name: 'Renukappa',
  about_heading: 'Quiet Works Shaped by Memory, Light, and Pigment',
  artist_bio:
    'Renukappa is an independent visual artist whose studio practice bridges classical glazing, Indian tonal sensibilities, and contemplative studies of nature. Each original work is built slowly in translucent layers, inviting unhurried observation.',
  artist_philosophy:
    'A painting should not announce itself from across a crowded room; it should wait in stillness until the viewer slows down enough to meet it. Working with earth ochres, deep umbers, and muted crimson glazes, the focus remains on atmosphere, permanence, and quiet light.',
  artist_image_url: '',

  // Studio / Gallery Location (leave empty until confirmed by the artist)
  location_name: '',
  address: '',
  city: '',
  state: '',
  country: '',
  google_maps_url: '',

  // Direct Contact Information (configure real values once confirmed)
  contact_email: '',
  contact_phone: '',
  whatsapp_number: '',
  instagram_url: 'https://www.instagram.com/renukappas.co',

  // Enquiry Customization
  enquiry_button_text: 'Enquire',
  enquiry_message:
    'Hello, I would like to enquire about "{title}" ({year}, {medium}, {size}) from Renukappa\'s Art.',

  // Help & Enquiry Copy
  help_heading: 'Acquisitions, Viewing Appointments & Enquiries',
  help_content:
    'Every painting presented in Renukappa’s Art is an original, one-of-a-kind work. Private viewings, high-resolution detail photographs, and acquisition conversations are handled personally rather than through an automated checkout.',
};

export const defaultFaqs = [
  {
    id: 'faq-01',
    question: 'How can I enquire about a painting?',
    answer:
      'Open any work in the exhibition and select Enquire beneath its title and dimensions. You can reach out directly using the listed contact number, WhatsApp (when configured), or Instagram direct message with the artwork title.',
    sort_order: 1,
    is_published: true,
  },
  {
    id: 'faq-02',
    question: 'Are all artworks original?',
    answer:
      'Yes. Every work offered through the private exhibition is an original painting created by the artist—never mass-produced prints—unless explicitly noted otherwise.',
    sort_order: 2,
    is_published: true,
  },
  {
    id: 'faq-03',
    question: 'Can I request additional artwork photographs?',
    answer:
      'Yes. Upon enquiry, close-up detail views of brushwork, surface texture, framing edges, and natural-light studio photographs can be shared privately before you decide.',
    sort_order: 3,
    is_published: true,
  },
  {
    id: 'faq-04',
    question: 'Are the listed prices final?',
    answer:
      'Displayed prices are indicative gallery estimates in Indian Rupees (INR) and are subject to confirmation upon direct enquiry, along with framing and insured crating details.',
    sort_order: 4,
    is_published: true,
  },
  {
    id: 'faq-05',
    question: 'How can I contact the artist or arrange a studio visit?',
    answer:
      'You may reach the studio through the contact details listed on the Help and About pages, or via Instagram at @renukappas.co. Studio viewing appointments are scheduled privately.',
    sort_order: 5,
    is_published: true,
  },
];
