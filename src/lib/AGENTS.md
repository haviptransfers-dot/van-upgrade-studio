# Booking form architecture

- Keep calculator booking logic in transferBooking.ts and reuse homepageFares.ts; customer selections must never change the owner's fare rules.
- Submit booking forms only through Netlify Forms with a matching static field inventory; preview hosting must not report a successful request or add database/email side effects.