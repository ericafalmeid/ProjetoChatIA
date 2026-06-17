-- ==========================================
-- SCRIPT DE SEED PARA O BANCO DE DADOS
-- Este arquivo preenche o banco com dados iniciais para testes locais.
-- ==========================================

-- 1. Inserir Usuários (Admins e Comuns)
INSERT INTO users (id, name, email, password_hash, role) VALUES 
('11111111-1111-1111-1111-111111111111', 'Admin PixPro', 'admin@pixpro.com', 'hash_admin_123', 'ADMIN'),
('22222222-2222-2222-2222-222222222222', 'João Designer', 'joao@design.com', 'hash_joao_123', 'REGISTERED'),
('33333333-3333-3333-3333-333333333333', 'Maria Marketing', 'maria@agencia.com', 'hash_maria_123', 'REGISTERED')
ON CONFLICT (email) DO NOTHING;

-- 2. Inserir Projetos
INSERT INTO projects (id, user_id, name, category) VALUES 
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'Logotipos Outono', 'Design Gráfico'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'Restauração Fotos Antigas', 'Fotografia'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 'Campanha de Ads Natal', 'Marketing Digital')
ON CONFLICT DO NOTHING;

-- 3. Inserir Imagens (Cobrindo todos os cenários do ENUM de status)
INSERT INTO images (id, project_id, original_url, processed_url, status, metadata) VALUES 
-- Imagem Pendente (Aguardando processamento)
('10000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'http://cdn.pixpro.com/raw/img_01.jpg', NULL, 'PENDING', '{"modelo": "background-removal", "prioridade": "alta"}'::jsonb),

-- Imagem Processando
('10000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'http://cdn.pixpro.com/raw/img_02.jpg', NULL, 'PROCESSING', '{"modelo": "upscale", "escala": "4x"}'::jsonb),

-- Imagem Concluída (Com URL processada)
('10000000-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'http://cdn.pixpro.com/raw/foto_antiga.png', 'http://cdn.pixpro.com/processed/foto_nova.png', 'COMPLETED', '{"modelo": "face-restoration", "filtros": ["denoise", "colorization"]}'::jsonb),

-- Imagem que Falhou
('10000000-0000-0000-0000-000000000004', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'http://cdn.pixpro.com/raw/corrompida.jpg', NULL, 'FAILED', '{"modelo": "background-removal", "erro": "formato_nao_suportado"}'::jsonb)
ON CONFLICT DO NOTHING;

-- 4. Inserir Eventos no Outbox (Simulando a fila)
INSERT INTO outbox_events (aggregate_type, aggregate_id, event_type, payload, processed_at) VALUES 
-- Um evento pendente de envio para o RabbitMQ
('IMAGE', '10000000-0000-0000-0000-000000000001', 'IMAGE_UPLOADED', '{"action": "start_processing", "model": "background-removal"}'::jsonb, NULL),

-- Um evento que já foi enviado/processado
('IMAGE', '10000000-0000-0000-0000-000000000003', 'IMAGE_PROCESSING_COMPLETED', '{"action": "notify_user", "success": true}'::jsonb, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
