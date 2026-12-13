// FAQ text, verbatim from assets-in/faq.md.
// `answerHtml` is only used where a link was added (RSVP, registry); its text matches `a`.
export interface FaqItem {
  q: string;
  a: string;
  answerHtml?: string;
}

export { REGISTRY_URL } from '../config';

export const faq: FaqItem[] = [
  {
    q: 'What time should I arrive?',
    a: 'The ceremony starts at 5:30 PM, so please plan to arrive around 5:00 PM to find parking and get seated.',
  },
  {
    q: "What if I'm running late?",
    a: "Once the ceremony begins at 5:30, we won't be seating latecomers. If you arrive after that, we'll be happy to welcome you at cocktail hour right after the ceremony.",
  },
  {
    q: 'Are kids invited?',
    a: 'We love your little ones, but our wedding is adults only. We hope this gives you a night off to celebrate with us!',
  },
  {
    q: 'Can I bring a plus-one?',
    a: "To keep our celebration intimate, we're only able to accommodate the guests named on your invitation. Thank you so much for understanding. We can't wait to celebrate with you!",
  },
  {
    q: 'When do I need to RSVP by?',
    a: 'Please RSVP by September 30, 2027, so we can finalize our headcount.',
    answerHtml: 'Please <a href="#rsvp">RSVP</a> by September 30, 2027, so we can finalize our headcount.',
  },
  {
    q: 'What should I wear?',
    a: 'Our dress code is formal, so think suits and ties, long dresses, or elegant cocktail dresses. We kindly ask that guests avoid white and white-adjacent colors, including ivory, cream, champagne, and very light pastels. Miami evenings in December are usually mild, but you may want a light layer just in case.',
  },
  {
    q: 'Where is the wedding, and is there parking?',
    a: "Our ceremony and reception will both be at The Cocoplum Woman's Club, a historic 1926 landmark in Coral Gables, so you won't need to travel between locations. The Cocoplum, 1375 Sunset Drive, Coral Gables, FL 33143. There's parking in front of the building, plus street parking along the sides. You're also welcome to park at the church right next door. We recommend arriving a little early to grab a spot!",
  },
  {
    q: 'Where are you registered?',
    a: 'You can find our registry on the Registry page. Your presence is the best gift, truly!',
    answerHtml:
      'You can find our registry on the <a href="#registry">Registry page</a>. Your presence is the best gift, truly!',
  },
];
