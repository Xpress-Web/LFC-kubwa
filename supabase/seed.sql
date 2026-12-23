-- =====================================================================
-- Living Faith Church — starting content (OPTIONAL)
-- Run AFTER schema.sql. Everything here is normal database content: the admin
-- can edit or delete any row from the Admin panel. Safe to run only once.
-- =====================================================================

insert into public.church_info
  (id, church_name, branch, address, phone, email, bank_name, account_name, account_number)
values
  (1, 'Living Faith Church', 'Phase 4, NEPA Road, Kubwa',
   'Phase 4, NEPA Road, Kubwa-Abuja, Nigeria',
   '+234 700 2211 022', 'gbenga4greatness23@gmail.com',
   '', 'Living Faith Church, Phase 4, NEPA Road, Kubwa', '7035136085')
on conflict (id) do nothing;

insert into public.events (title, date, time, location, description, created_at) values
  ('Sunday Worship Service', 'Every Sunday', '7:00am – 9:00am & 9:00am – 11:00am', 'Church Auditorium',
   'Come ready to worship, learn, connect and experience God''s presence.', now() - interval '3 minutes'),
  ('Midweek Communion Service', 'Every Wednesday', '5:30pm', 'Church Auditorium',
   'Join us for a powerful time of worship, communion and God''s Word.', now() - interval '2 minutes'),
  ('Covenant Hour of Prayer', 'Monday – Saturday', '5:30am – 6:30am', 'Church Auditorium',
   null, now() - interval '90 seconds'),
  ('Winner Satellite Fellowship', 'Saturday', '5:00pm – 6:00pm', 'Church Auditorium',
   'Connect with others and grow together in faith and fellowship.', now() - interval '1 minute');

insert into public.testimonies (name, title, message, status, created_at) values
  (null, '5 MONTHS OF JOBLESSNESS CANCELLED', 'I want to thank God for the gift of a job, and for the projects I now get to work on. For five months, I was jobless and stranded. I kept trusting God and believing that my testimony would come. Today, I am grateful to God for answering my prayers and giving me a new opportunity.', 'Approved', '2026-07-26'::timestamptz),
  (null, 'HEALED OF NECK AND SHOULDER PAINS', 'Since this year, I have been suffering from muscle pains in my neck and shoulders. I received the prophetic word of healing and believed God for my healing. I am grateful to God for restoring my health and giving me freedom from the pain.', 'Approved', '2026-05-31'::timestamptz),
  (null, 'FOURTEEN YEARS CHILDLESSNESS TERMINATED', 'After 11 years of waiting, in September 2023, God blessed us with a baby boy. Sadly, we lost him three days after his birth. We continued trusting God and holding on to His Word. We thank God for His faithfulness and for bringing joy and restoration to our family.', 'Approved', '2026-05-30'::timestamptz),
  (null, 'HEALED FROM SEVERE BACK PAIN', 'I have returned like that on leaper to give thanks to God for healing me. Last Sunday while getting ready for church, I was afflicted with severe back pain. I trusted God for my healing and today I am completely free from the pain. I return all the glory to God.', 'Approved', '2026-04-04'::timestamptz);

insert into public.books (title, author, type, cover, read_link, download_link, created_at) values
  ('ALL YOU NEED TO HAVE ALL YOUR NEEDS MET', 'DAVID A. OYEDEPO', 'e-Book', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ7JZHSHV_rbsCnnvP42NzKjUCCtccHBUvPWqD0di2ajIz1--qUNB1LP30WKbv8GV961imXeG8BM5yhUOJ4uvDsiqIjtgx7FVfZDDxOVTJ2HQ&s=10', 'https://domionlinestore.org/product/all-you-need-to-have-all-your-needs-met/', 'https://domionlinestore.org/product/all-you-need-to-have-all-your-needs-met/', now() - interval '5 minutes'),
  ('SUCCESS STRATEGIES', 'DAVID A. OYEDEPO', 'e-Book', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSZNH05mxubNFmdnms6YFOC9fvvBt5t0Hjs98SVyNsr7g&s=10', 'https://domionlinestore.org/product/success-strategies/', 'https://domionlinestore.org/product/success-strategies/', now() - interval '4 minutes'),
  ('ARISE AND BE HEALED', 'FAITH A. OYEDEPO', 'e-Book', 'https://domionlinestore.org/wp-content/uploads/2020/08/AriseandbeHealed__33083-150x200.webp', 'https://domionlinestore.org/product/arised-and-be-healed/', 'https://domionlinestore.org/product/arised-and-be-healed/', now() - interval '3 minutes'),
  ('YOU SHALL NOT BE BARREN', 'DAVID A. OYEDEPO', 'e-Book', 'https://domionlinestore.org/wp-content/uploads/2025/01/YouShallNotbeBarren__01816-300x400.png', 'https://domionlinestore.org/product/you-shall-not-be-barren/', 'https://domionlinestore.org/product/you-shall-not-be-barren/', now() - interval '2 minutes'),
  ('BORN TO WIN', 'DAVID A. OYEDEPO', 'e-Book', 'https://domionlinestore.org/wp-content/uploads/2020/08/Born_to_Win-3__17292-150x200.webp', 'https://domionlinestore.org/product/born-to-win/', 'https://domionlinestore.org/product/born-to-win/', now() - interval '1 minutes');

insert into public.hero_slides (label, title, text, button_label, button_link, position) values
  ('', 'Welcome to Living Faith Church',
       'Encounter God through the Word, Worship, and Testimonies of His mighty works.',
       'About Us', '/about', 1),
  ('', 'Sunday Service',
       'Join us every Sunday to worship, learn and grow together.',
       'Service Times', '/events', 2),
  ('Prophetic Focus, October', 'MY COMFORTER IS HERE',
       'Isa. 44:3-5', 'Watch Sermons', '/sermons', 3),
  ('', 'Testimonies',
       'Be inspired by God''s faithfulness in the lives of worshippers worldwide.',
       'Read Testimonies', '/testimonies', 4),
  ('', 'Word Resources',
       'Access messages, books, and devotionals that build your faith.',
       'Explore Resources', '/books', 5),
  ('', 'Giving & Partnerships',
       'Partner with the gospel and support kingdom projects.',
       'Give Online', '/giving', 6);