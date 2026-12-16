-- Optional demo fixtures from the repository, not a restoration.
-- No changes if a table has any existing rows. Never deletes or overwrites.
BEGIN;
SET LOCAL lock_timeout = '5s';
LOCK TABLE public.garments, public.materials IN SHARE ROW EXCLUSIVE MODE;
INSERT INTO public.garments (name,type,description,image_url,price,category,created_at,updated_at)
SELECT sample.*, statement_timestamp()::text, statement_timestamp()::text
FROM (VALUES
  ('Banarasi Silk Saree','saree','Banarasi silk with gold zari work.','https://placehold.co/400x600/D4AF37/FFFFFF?text=Banarasi+Silk+Saree',375.0,'women'),
  ('Anarkali Suit','anarkali','Thread embroidery and mirror work.','https://placehold.co/400x600/D4AF37/FFFFFF?text=Anarkali+Suit',225.0,'women'),
  ('Traditional Lehenga Choli','lehenga-choli','Lehenga with sequin and gota patti details.','https://placehold.co/400x600/D4AF37/FFFFFF?text=Traditional+Lehenga+Choli',350.0,'women')
) AS sample(name,type,description,image_url,price,category)
WHERE NOT EXISTS (SELECT 1 FROM public.garments);

INSERT INTO public.materials (name,origin,gsm,stretch,drape,colors,texture_url,care_instructions,artisan_origin,created_at,updated_at)
SELECT sample.*, statement_timestamp()::text, statement_timestamp()::text
FROM (VALUES
  ('Banarasi Silk','Varanasi',180,0.02,0.85,'["#8B0000","#FFD700"]','https://placehold.co/400x400/8B0000/FFFFFF?text=Banarasi+Silk','Dry clean only.','Varanasi weaving tradition.'),
  ('Chanderi Cotton','Madhya Pradesh',120,0.15,0.75,'["#F5F5DC","#E6E6FA"]','https://placehold.co/400x400/F5F5DC/000000?text=Chanderi+Cotton','Hand wash in cold water.','Chanderi weaving tradition.'),
  ('Kanjeevaram Silk','Tamil Nadu',200,0.01,0.90,'["#8B4513","#FFD700"]','https://placehold.co/400x400/8B4513/FFFFFF?text=Kanjeevaram+Silk','Dry clean only.','Kanchipuram weaving tradition.')
) AS sample(name,origin,gsm,stretch,drape,colors,texture_url,care_instructions,artisan_origin)
WHERE NOT EXISTS (SELECT 1 FROM public.materials);
COMMIT;
