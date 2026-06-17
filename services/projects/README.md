# Projects Service - PixPro

Serviço especializado de Gerenciamento de Projetos para a plataforma PixPro. Este microsserviço funciona como um container lógico para organizar fluxos de trabalho, permitindo que os usuários agrupem suas imagens e tarefas de IA de forma estruturada.

## Tecnologias
- **Node.js** com **Express**
- **TypeScript**
- **PostgreSQL** (Persistência)
- **JWT** (Validação de acesso e identificação de usuário)
- **Joi** (Validação de schemas/DTOs)

## Como Rodar

### Via NPM (Desenvolvimento Local)

```bash
npm run dev:projects
```

## Endpoints

Todas as rotas exigem autenticação via cabeçalho `Authorization: Bearer <token>`.

### 1. Listar Projetos
Recupera todos os projetos vinculados ao usuário autenticado, incluindo contadores de imagens por status.
- **URL:** `/projects` (Ou `/api/projects` via Gateway)
- **Método:** `GET`
- **Query Params:**
  - `page`: Número da página (Padrão: 1)
  - `limit`: Itens por página (Padrão: 10)
- **Respostas:**
  - `200 OK`: Lista de projetos com paginação e metadados de imagens.

### 2. Criar Projeto
Define um novo container lógico para tarefas.
- **URL:** `/projects` (Ou `/api/projects` via Gateway)
- **Método:** `POST`
- **Corpo (JSON):**
  ```json
  {
    "name": "Nome do Projeto",
    "category": "Marketing"
  }
  ```
- **Respostas:**
  - `201 Created`: Projeto criado com sucesso.
  - `400 Bad Request`: Nome ausente ou inválido.

### 3. Detalhes do Projeto
Visualiza informações específicas e contadores de um projeto.
- **URL:** `/projects/:id` (Ou `/api/projects/:id` via Gateway)
- **Método:** `GET`
- **Respostas:**
  - `200 OK`: Detalhes do projeto.
  - `404 Not Found`: Projeto não existe.
  - `403 Forbidden`: O projeto não pertence ao usuário.

### 4. Atualizar Projeto
Permite editar o nome ou categoria.
- **URL:** `/projects/:id` (Ou `/api/projects/:id` via Gateway)
- **Método:** `PUT`
- **Corpo (JSON):**
  ```json
  {
    "name": "Novo Nome",
    "category": "Nova Categoria"
  }
  ```
- **Respostas:**
  - `200 OK`: Projeto atualizado.
  - `400 Bad Request`: Dados inválidos.

### 5. Remover Projeto
Exclui o projeto e todas as referências de imagens (Cascade).
- **URL:** `/projects/:id` (Ou `/api/projects/:id` via Gateway)
- **Método:** `DELETE`
- **Respostas:**
  - `204 No Content`: Excluído com sucesso.
  - `403 Forbidden`: Sem permissão para excluir.

### 6. Métricas Administrativas
Endpoint protegido exclusivo para administradores, consolidando dados estatísticos globais.
- **URL:** `/admin/metrics` (Ou `/api/admin/metrics` via Gateway)
- **Método:** `GET`
- **Segurança:** Requer Token JWT de usuário com `role === 'ADMIN'`.
- **Respostas:**
  - `200 OK`: Retorna o total de usuários, imagens processadas por status, tempo médio de processamento e taxas de erro.
  - `403 Forbidden`: O usuário não possui permissão de administrador.

## Segurança e Arquitetura
- **Ownership:** Um usuário só pode visualizar, editar ou excluir projetos criados por ele mesmo (validado via `userId` no JWT).
- **Isolamento de Dados:** Utiliza o padrão **Repository** para separar a lógica de acesso ao banco (SQL) da lógica de negócio.
- **Validação:** Todos os inputs são validados via **Joi** antes de chegarem ao serviço.

## Variáveis de Ambiente Necessárias
As seguintes variáveis devem estar no arquivo `.env` da raiz:
- `PROJECTS_PORT`: Porta do serviço (Padrão: 3003).
- `POSTGRES_HOST`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`: Dados de conexão com o banco.
- `JWT_SECRET`: Mesma chave utilizada pelo Auth Service para validar a autenticidade dos tokens.
