# Booking form architecture

- Keep calculator booking logic in transferBooking.ts and reuse homepageFares.ts; customer selections must never change the owner's fare rules.
- Submit booking forms only through Netlify Forms with a matching static field inventory; preview hosting must not report a successful request or add database/email side effects.
- Keep booking pickup and drop-off separate in validation, confirmation summaries, WhatsApp/email drafts and the matching Netlify static inventory, so each destination survives every booking channel.
