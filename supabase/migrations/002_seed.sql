-- =====================================================================
-- Données de départ (à exécuter après 001_init.sql)
-- =====================================================================

insert into public.settings (id) values (1) on conflict (id) do nothing;

-- Textes de départ du règlement : à adapter depuis le panel admin > Paramètres.
insert into public.regulations (title, content, sort_order) values
('Conditions de réservation',
 'Toute réservation faite depuis le site est une demande. Elle n''est validée qu''après confirmation du gestionnaire via WhatsApp. Le créneau n''est garanti qu''une fois la confirmation reçue.', 1),
('Respect des horaires',
 'Les séances commencent et se terminent à l''heure réservée. Merci de libérer le terrain à la fin de votre créneau pour permettre au groupe suivant de jouer à l''heure.', 2),
('Retards',
 'En cas de retard, prévenez le gestionnaire par WhatsApp. Un retard est pris sur le temps de jeu réservé et ne prolonge pas la séance.', 3),
('Annulations',
 'Toute annulation doit être signalée au gestionnaire par WhatsApp le plus tôt possible afin de libérer le créneau pour d''autres joueurs.', 4),
('Respect des installations',
 'Portez des chaussures adaptées au terrain synthétique. Jetez vos déchets dans les poubelles prévues. Toute dégradation du matériel ou des installations est à la charge du groupe qui a réservé.', 5),
('Remboursements',
 'Les conditions de remboursement sont fixées par le gestionnaire. Pour toute question, contactez-le directement par WhatsApp.', 6);
