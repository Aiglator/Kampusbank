Base de données
# = foreign keys
User(id, lastname, firstname, email, phone, postal, password, admin)

comptes_bancaires(id,refernce,iban,type,amount,statut)

transactions(id, #comptes_bancaires_sender, #comptes_bancaires_receiver, type, amount, status)



Relations
• Un user peut avoir plusieurs comptes bancaires (1:N)
• Un compte bancaire peut avoir plusieurs transactions (1:N)
• Une transaction de virement relie deux comptes (N:N via compte_destinataire_id)

Typage

User(Primary key auto-increment id, varchar(100) lastname, varchar(100)  firstname, varchar(254) not null email, varchar(20) phone, varchar(10) postal, varchar(255) not null password, boolean admin , datetime create_at, datetime update_at)

comptes_bancaires(primary key id, int #reference_utilisateur, varchar(34) iban, varchar(25) type, DECIMAL(10,2) amount, varchar(25) statut)

transactions(Primary key auto-increment id, foreign keys  int #comptes_bancaires_sender, foreign keys int #comptes_bancaires_receiver, enum type, DECIMAL(15,2) amount, enum status, datetime create_at)



corrections

Relations
- Un user peut avoir plusieurs comptes bancaires (1:N)
- Un compte bancaire peut émettre plusieurs transactions (1:N via comptes_bancaires_sender)
- Un compte bancaire peut recevoir plusieurs transactions (1:N via comptes_bancaires_receiver)
- Une transaction de virement relie deux comptes (sender + receiver)

Typage

User(primary key int unsigned auto-increment id, varchar(100) not null lastname, varchar(100) not null firstname, varchar(254) not null unique email, varchar(20) phone, varchar(10) postal, varchar(255) not null password, boolean not null default false admin, datetime not null default current_timestamp created_at, datetime not null default current_timestamp on update current_timestamp updated_at)

comptes_bancaires(primary key int unsigned auto-increment id, foreign key int unsigned not null #reference_utilisateur, varchar(34) not null unique iban, enum('courant','livret_a','pel') not null type, decimal(15,2) not null default 0 balance, enum('actif','bloque') not null default 'actif' statut, datetime not null default current_timestamp created_at)

transactions(primary key int unsigned auto-increment id, foreign key int unsigned null #comptes_bancaires_sender, foreign key int unsigned null #comptes_bancaires_receiver, enum('deposit','withdrawal','transfer') not null type, decimal(15,2) not null amount, enum('pending','completed','failed') not null default 'pending' status, datetime not null default current_timestamp created_at)