-- =====================================================================
-- 003 : mise à jour « LES CHAMPIONS » (V2)
--   - ouvert 7 jours sur 7, de 06h00 à minuit
--   - règlements : 4 catégories (icône + mise en évidence)
-- Tarifs inchangés : 10 000 FCFA/h avant 18h, 15 000 FCFA/h dès 18h.
--
-- SÛRE à exécuter sur une base qui contient déjà des données :
--   * aucune table n'est supprimée ni vidée ;
--   * les réservations (bookings), les créneaux bloqués et l'historique
--     ne sont pas touchés ;
--   * on peut l'exécuter plusieurs fois sans créer de doublons.
-- À exécuter après 001_init.sql et 002_seed.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Horaires et jours d'ouverture
-- Les fonctions SQL lisent ces valeurs dans "settings" : rien d'autre à changer.
-- ---------------------------------------------------------------------
alter table public.settings alter column opening_time set default '06:00';
alter table public.settings alter column opening_days set default '{0,1,2,3,4,5,6}';

update public.settings
   set opening_time = '06:00',
       closing_time = '00:00',
       opening_days = '{0,1,2,3,4,5,6}'   -- 0 = dimanche ... 6 = samedi
 where id = 1;

-- ---------------------------------------------------------------------
-- 2. Règlements : deux colonnes en plus (les anciennes règles restent)
--    icon      : null = règle générale (liste dépliante)
--                sinon = carte de catégorie avec icône
--                valeurs : hygiene | no-smoking | health | clean | info
--    highlight : true = carte mise en évidence (rouge)
-- ---------------------------------------------------------------------
alter table public.regulations add column if not exists icon text
  check (icon is null or icon in ('hygiene','no-smoking','health','clean','info'));
alter table public.regulations add column if not exists highlight boolean not null default false;

-- Les 4 nouvelles catégories passent avant les anciennes règles.
-- Une ligne = une règle (affichée en puces sur le site).
-- On n'insère que celles qui n'existent pas déjà.
insert into public.regulations (title, content, sort_order, icon, highlight)
select v.title, v.content, v.sort_order, v.icon, v.highlight
from (values
  ('Hygiène des toilettes',
   E'Tirer la chasse d''eau après chaque utilisation.\nLaisser les toilettes propres après utilisation.\nIl est interdit de jeter des sachets ou du papier dans les toilettes.\nUtiliser les poubelles mises à disposition pour jeter les déchets.',
   -40, 'hygiene', false),
  ('Interdiction de fumer et de consommer des drogues',
   E'Il est strictement interdit de fumer sur le terrain et aux alentours du terrain.\nLa consommation de drogues est strictement interdite sur le terrain et aux alentours du terrain.',
   -30, 'no-smoking', true),
  ('Blessures et présence de sang',
   E'En cas de blessure entraînant un saignement, le joueur concerné doit immédiatement quitter le terrain.\nLa plaie doit être nettoyée et prise en charge avant toute éventuelle reprise du jeu.\nToute trace de sang présente sur le terrain doit être nettoyée et désinfectée avant la reprise de l''activité.\nLa reprise du jeu doit attendre que la zone soit propre et sécurisée.',
   -20, 'health', false),
  ('Propreté après les matchs',
   E'Le groupe ayant réservé le terrain est responsable du ramassage de ses déchets après le match.\nLes bouteilles, sachets, mouchoirs et autres déchets doivent être déposés dans les poubelles.\nIl est strictement interdit de laisser des déchets sur le terrain.\nChaque groupe doit laisser les installations propres avant son départ.',
   -10, 'clean', false)
) as v(title, content, sort_order, icon, highlight)
where not exists (select 1 from public.regulations r where r.title = v.title);
