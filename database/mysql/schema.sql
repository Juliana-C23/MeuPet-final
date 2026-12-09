-- Cria o banco e as tabelas ausentes, sem apagar dados existentes.
-- Não atualiza automaticamente a estrutura de tabelas existentes.
-- Faça backup antes de executar scripts de migração.

-- Modelo relacional do MeuPet+ (MySQL 8.0).

CREATE DATABASE IF NOT EXISTS meupet CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE meupet;

CREATE TABLE IF NOT EXISTS contas (
 id_conta CHAR(36) PRIMARY KEY,
 email VARCHAR(254) NOT NULL UNIQUE,
 tipo_conta ENUM('tutor','clinica','veterinario') NOT NULL,
 nome VARCHAR(150) NOT NULL,
 cpf_criptografado VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NULL,
 cpf_indice CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL UNIQUE,
 telefone VARCHAR(30) NOT NULL DEFAULT '',
 data_nascimento DATE NULL,
 foto_perfil MEDIUMTEXT NULL,
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT chk_conta_cpf_protegido CHECK ((cpf_criptografado IS NULL AND cpf_indice IS NULL) OR (cpf_criptografado IS NOT NULL AND cpf_indice IS NOT NULL AND CHAR_LENGTH(cpf_criptografado)=52 AND CHAR_LENGTH(cpf_indice)=64))
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS clinicas (
 id_clinica CHAR(36) PRIMARY KEY,
 id_conta_responsavel CHAR(36) NOT NULL UNIQUE,
 nome VARCHAR(150) NOT NULL,
 cnpj CHAR(14) NOT NULL,
 foto MEDIUMTEXT NULL,
 UNIQUE KEY uq_clinicas_cnpj (cnpj),
 cidade VARCHAR(150) NOT NULL DEFAULT '',
 especialidades VARCHAR(500) NOT NULL DEFAULT '',
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT fk_clinica_conta FOREIGN KEY (id_conta_responsavel) REFERENCES contas(id_conta)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS veterinarios (
 id_veterinario CHAR(36) PRIMARY KEY,
 id_clinica CHAR(36) NOT NULL,
 id_conta CHAR(36) NULL UNIQUE,
 nome VARCHAR(150) NOT NULL,
 crmv VARCHAR(40) NOT NULL,
 especialidades VARCHAR(500) NOT NULL,
 biografia TEXT,
 foto MEDIUMTEXT,
 email VARCHAR(254),
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT uq_veterinario_clinica_crmv UNIQUE (id_clinica,crmv),
 CONSTRAINT fk_veterinario_clinica FOREIGN KEY (id_clinica) REFERENCES clinicas(id_clinica) ON DELETE CASCADE,
 CONSTRAINT fk_veterinario_conta FOREIGN KEY (id_conta) REFERENCES contas(id_conta) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS animais (
 id_animal CHAR(36) PRIMARY KEY,
 id_tutor CHAR(36) NOT NULL,
 nome_animal VARCHAR(150) NOT NULL,
 especie_animal VARCHAR(80) NOT NULL,
 especie_detalhada VARCHAR(100) NULL,
 raca VARCHAR(100) NULL,
 data_nascimento DATE NULL,
 data_adocao DATE NULL,
 peso_kg DECIMAL(7,2) NULL,
 cor VARCHAR(100) NULL,
 ficha_completa JSON NOT NULL,
 historico_titularidade JSON NOT NULL,
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX idx_animal_tutor (id_tutor),
 INDEX idx_animal_nome (nome_animal),
 INDEX idx_animal_especie (especie_animal),
 CONSTRAINT fk_animal_tutor FOREIGN KEY (id_tutor) REFERENCES contas(id_conta)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS compartilhamentos_animais (
 id_compartilhamento CHAR(36) PRIMARY KEY,
 id_animal CHAR(36) NOT NULL,
 id_tutor_principal CHAR(36) NOT NULL,
 id_corresponsavel CHAR(36) NOT NULL,
 situacao ENUM('pendente','aceita','recusada') NOT NULL DEFAULT 'pendente',
 troca_principal ENUM('pendente') NULL,
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uq_compartilhamento_pet_tutor (id_animal,id_corresponsavel),
 INDEX idx_compartilhamento_destinatario (id_corresponsavel,situacao),
 CONSTRAINT fk_compartilhamento_pet FOREIGN KEY (id_animal) REFERENCES animais(id_animal) ON DELETE CASCADE,
 CONSTRAINT fk_compartilhamento_principal FOREIGN KEY (id_tutor_principal) REFERENCES contas(id_conta),
 CONSTRAINT fk_compartilhamento_corresponsavel FOREIGN KEY (id_corresponsavel) REFERENCES contas(id_conta)
) ENGINE=InnoDB;

-- Entidade independente para consultas, exames, vacinas e tratamentos.
-- Os detalhes complementares são dados flexíveis, mas as principais informações
-- ficam em colunas tipadas para permitir pesquisas e relatórios SQL.
CREATE TABLE IF NOT EXISTS registros_saude (
 id_registro CHAR(36) PRIMARY KEY,
 id_animal CHAR(36) NOT NULL,
 tipo_registro ENUM('consulta','exame','vacina','tratamento') NOT NULL,
 titulo VARCHAR(200) NOT NULL,
 data_registro DATE NOT NULL,
 situacao ENUM('agendado','realizado') NOT NULL DEFAULT 'agendado',
 data_realizacao DATETIME NULL,
 resultado TEXT NULL,
 diagnostico TEXT NULL,
 observacoes TEXT NULL,
 detalhes_complementares JSON NULL,
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX idx_registro_animal_data (id_animal,data_registro),
 INDEX idx_registro_tipo_situacao (tipo_registro,situacao),
 CONSTRAINT fk_registro_animal FOREIGN KEY (id_animal) REFERENCES animais(id_animal) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Anexos de resultados e laudos, vinculados a cada registro de saúde.
CREATE TABLE IF NOT EXISTS anexos_registros (
 id_anexo CHAR(36) PRIMARY KEY,
 id_registro CHAR(36) NOT NULL,
 nome_arquivo VARCHAR(255) NOT NULL,
 tipo_arquivo VARCHAR(100) NOT NULL,
 conteudo_arquivo MEDIUMTEXT NOT NULL,
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_anexo_registro (id_registro),
 CONSTRAINT fk_anexo_registro FOREIGN KEY (id_registro) REFERENCES registros_saude(id_registro) ON DELETE CASCADE
) ENGINE=InnoDB;

-- A aprovação do tutor dá acesso a cada veterinário individualmente.
CREATE TABLE IF NOT EXISTS solicitacoes_veterinarios (
 id_solicitacao CHAR(36) PRIMARY KEY,
 id_animal CHAR(36) NULL,
 id_tutor_destinatario CHAR(36) NOT NULL,
 id_veterinario CHAR(36) NOT NULL,
 situacao ENUM('pendente','aceita','recusada') NOT NULL DEFAULT 'pendente',
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uq_pet_veterinario (id_animal,id_veterinario),
 INDEX idx_vet_situacao (id_veterinario,situacao),
 INDEX idx_solicitacao_tutor (id_tutor_destinatario,situacao),
 CONSTRAINT fk_solicitacao_tutor FOREIGN KEY (id_tutor_destinatario) REFERENCES contas(id_conta) ON DELETE CASCADE,
 CONSTRAINT fk_solicitacao_pet FOREIGN KEY (id_animal) REFERENCES animais(id_animal) ON DELETE CASCADE,
 CONSTRAINT fk_solicitacao_vet FOREIGN KEY (id_veterinario) REFERENCES veterinarios(id_veterinario) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Agendamentos solicitados pelo tutor e encaminhados pela clínica.
CREATE TABLE IF NOT EXISTS encaminhamentos_atendimento (
 id_atendimento CHAR(36) PRIMARY KEY,
 id_animal CHAR(36) NOT NULL,
 id_tutor CHAR(36) NOT NULL,
 id_clinica CHAR(36) NOT NULL,
 id_veterinario CHAR(36) NULL,
 tipo_atendimento ENUM('consulta','exame','vacina','tratamento') NOT NULL,
 titulo VARCHAR(200) NOT NULL,
 data_solicitada DATE NOT NULL,
 motivo TEXT NULL,
 situacao ENUM('solicitado','encaminhado','aguardando_autorizacao','autorizado','realizado','recusado') NOT NULL DEFAULT 'solicitado',
 observacoes_veterinario TEXT NULL,
 diagnostico TEXT NULL,
 resultado TEXT NULL,
 detalhes_complementares JSON NULL,
 id_solicitacao CHAR(36) NULL,
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 atualizado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX idx_atendimento_clinica_status (id_clinica,situacao,criado_em),
 INDEX idx_atendimento_vet_status (id_veterinario,situacao,data_solicitada),
 INDEX idx_atendimento_tutor (id_tutor,criado_em),
 CONSTRAINT fk_atendimento_animal FOREIGN KEY (id_animal) REFERENCES animais(id_animal) ON DELETE CASCADE,
 CONSTRAINT fk_atendimento_tutor FOREIGN KEY (id_tutor) REFERENCES contas(id_conta) ON DELETE CASCADE,
 CONSTRAINT fk_atendimento_clinica FOREIGN KEY (id_clinica) REFERENCES clinicas(id_clinica) ON DELETE CASCADE,
 CONSTRAINT fk_atendimento_vet FOREIGN KEY (id_veterinario) REFERENCES veterinarios(id_veterinario) ON DELETE SET NULL,
 CONSTRAINT fk_atendimento_solicitacao FOREIGN KEY (id_solicitacao) REFERENCES solicitacoes_veterinarios(id_solicitacao) ON DELETE SET NULL
) ENGINE=InnoDB;


-- Documentos enviados pelo tutor em cada solicitação de atendimento.
CREATE TABLE IF NOT EXISTS anexos_atendimentos (
 id_anexo CHAR(36) PRIMARY KEY,
 id_atendimento CHAR(36) NOT NULL,
 nome_arquivo VARCHAR(255) NOT NULL,
 tipo_arquivo VARCHAR(100) NOT NULL,
 conteudo_arquivo MEDIUMTEXT NOT NULL,
 criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX idx_anexo_atendimento (id_atendimento),
 CONSTRAINT fk_anexo_atendimento FOREIGN KEY (id_atendimento) REFERENCES encaminhamentos_atendimento(id_atendimento) ON DELETE CASCADE
) ENGINE=InnoDB;
