# Auth Service - PixPro

Serviço especializado de Autenticação e Autorização para a plataforma PixPro. Este microsserviço é responsável por gerenciar a transição de usuários anônimos para registrados, garantindo a segurança no acesso às funcionalidades de processamento de imagens.

## Tecnologias
- **Node.js** com **Express**
- **TypeScript**
- **PostgreSQL** (Persistência)
- **BCrypt** (Hashing de senhas)
- **JWT** (JSON Web Tokens para sessões distribuídas)
- **Joi** (Validação de schemas)

## Como Rodar

### Via NPM (Desenvolvimento Local)
Certifique-se de que o banco de dados PostgreSQL está rodando e as variáveis de ambiente no `.env` da raiz estão configuradas.
```bash
npm run dev:auth
```

## Endpoints

### 1. Registro de Usuário
Cria uma nova conta na plataforma.
- **URL:** `/register` (Ou `/api/auth/register` via Gateway)
- **Método:** `POST`
- **Corpo (JSON):**
  ```json
  {
    "name": "Nome do Usuário",
    "email": "usuario@exemplo.com",
    "password": "senha_segura"
  }
  ```
- **Respostas:**
  - `201 Created`: Usuário registrado com sucesso.
  - `400 Bad Request`: Dados inválidos (validação Joi).
  - `409 Conflict`: E-mail já cadastrado.

### 2. Login de Usuário
Autentica o usuário e gera um token de acesso.
- **URL:** `/login` (Ou `/api/auth/login` via Gateway)
- **Método:** `POST`
- **Corpo (JSON):**
  ```json
  {
    "email": "usuario@exemplo.com",
    "password": "senha_segura"
  }
  ```
- **Respostas:**
  - `200 OK`: Login bem-sucedido. Retorna o `token` JWT.
  - `401 Unauthorized`: Credenciais inválidas.

### 3. Atualização de Perfil
Atualiza os dados cadastrais do usuário autenticado (nome, e-mail e/ou senha).

> **Rota protegida** — requer token JWT válido no header `Authorization`.

- **URL:** `/users/me` (Ou `/api/auth/users/me` via Gateway)
- **Método:** `PUT`
- **Headers:**
  ```
  Authorization: Bearer <token>
  ```
- **Corpo (JSON):** *(todos os campos são opcionais)*
  ```json
  {
    "name": "Novo Nome",
    "email": "novo@email.com",
    "currentPassword": "senha_atual",
    "newPassword": "nova_senha_segura"
  }
  ```
  > **Obs:** Para trocar a senha, ambos `currentPassword` e `newPassword` são obrigatórios.
- **Respostas:**
  - `200 OK`: Perfil atualizado. Retorna os dados atualizados do usuário (sem a senha).
  - `400 Bad Request`: Dados inválidos ou `currentPassword` incorreta.
  - `401 Unauthorized`: Token ausente ou inválido.
  - `409 Conflict`: Novo e-mail já está em uso por outra conta.

---

### 4. Exclusão de Conta
Remove permanentemente a conta do usuário autenticado e todos os seus dados associados (projetos e imagens).

> **Rota protegida** — requer token JWT válido no header `Authorization`.

- **URL:** `/users/me` (Ou `/api/auth/users/me` via Gateway)
- **Método:** `DELETE`
- **Headers:**
  ```
  Authorization: Bearer <token>
  ```
- **Corpo (JSON):**
  ```json
  {
    "password": "senha_atual"
  }
  ```
- **Respostas:**
  - `200 OK`: Conta excluída com sucesso.
  - `400 Bad Request`: Senha incorreta ou ausente.
  - `401 Unauthorized`: Token ausente ou inválido.

---

## Segurança
- As senhas são armazenadas utilizando **BCrypt** com 10 salt rounds.
- A autenticação é baseada em **JWT**, permitindo que outros microsserviços validem a identidade do usuário de forma distribuída.
- Configuração de expiração de token definida para 1 dia.
- As rotas `/users/me` são protegidas pelo `authMiddleware`, que valida o JWT e injeta o `userId` no `request` antes de chegar ao controller.
- A exclusão de conta utiliza **cascade delete** no banco de dados, garantindo que todos os projetos e imagens do usuário sejam removidos atomicamente.

## Variáveis de Ambiente Necessárias
As seguintes variáveis devem estar no arquivo `.env` da raiz:
- `AUTH_PORT`: Porta do serviço (Padrão: 3002).
- `POSTGRES_HOST`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`: Dados de conexão com o banco.
- `JWT_SECRET`: Chave secreta para assinatura dos tokens.
