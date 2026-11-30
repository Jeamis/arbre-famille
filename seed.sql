-- Optionnel : reprend les 16 membres de l'ancienne version
insert into membres (id, prenom, nom, sexe, pere_id, mere_id, conjoint_id) values
('1','Paul','RAZANAKOLONA','M',null,null,'2'),
('2','Norovololona','RAJAOBELINA','F',null,null,'1'),
('3','Noroniaina','ANDRIAMASITERA','F','1','2','4'),
('4','Chemir','JEAN MENSORALY','M',null,null,'3'),
('5','Lamyah','RAZANAKOLONA JEAN MENSORALY','F','4','3',null),
('6','Mael','RAZANAKOLONA JEAN MENSORALY','M','4','3',null),
('7','Shayan','RAZANAKOLONA JEAN MENSORALY','M','4','3',null),
('8','Narindraniaina','ANDRIAMASITERA','F','1','2','9'),
('9','Maholiarisoa Heriniaina','JEAMIS','M',null,null,'8'),
('10','Aroniaina Mathyas','JEAMIS-RAZANAKOLONA','M','9','8',null),
('11','Ariniaina Warren','JEAMIS-RAZANAKOLONA','M','9','8',null),
('12','Andoniaina','ANDRIAMASITERA','F','1','2','13'),
('13','Maherizo','ANDRIANJATOVO','M',null,null,'12'),
('14','Nayah','','F','13','12',null),
('15','Andriniaina','RAZANAKOLONA ANDRIAMASITERA','F','1','2','16'),
('16','Adyl','LERY','M',null,null,'15');
