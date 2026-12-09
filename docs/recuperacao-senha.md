# Recuperação de senha (Supabase Auth)

A opção Esqueci minha senha está nos logins de tutor, clínica e veterinário.
O MySQL não armazena senhas e não precisa de alterações.

## Configuração necessária no painel Supabase
1. Authentication → URL Configuration: adicione `http://localhost:8080/recuperar-senha` à lista de Redirect URLs. Adicione também a URL exata HTTPS de produção quando houver.
2. Authentication → Email Templates → Reset Password: configure o assunto "Redefinição de senha — MeuPet+" e o corpo HTML:

```html
<h2>Redefinição de senha — MeuPet+</h2>
<p>Recebemos uma solicitação para redefinir sua senha.</p>
<p><a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=recovery">Redefinir minha senha</a></p>
<p>Se você não solicitou a alteração, ignore este e-mail.</p>
```

Não altere o template de confirmação de cadastro. O link padrão ConfirmationURL não é usado por este fluxo; é necessário configurar o template acima.
3. Configure o envio de e-mails/SMTP conforme as regras do seu projeto Supabase.

O link contém um token temporário de uso único. A página verifica o token somente ao enviar a nova senha; uma sessão isolada evita alterar a conta já conectada em outra área. A página remove o token da URL após a verificação. Não registre tokens em logs nem configure scripts de analytics na página.

## Teste manual
- Solicitar o link com uma conta de teste de cada perfil.
- Conferir o e-mail e abrir o link no navegador que executa o frontend.
- Confirmar que senhas diferentes são rejeitadas e que uma senha válida é salva.
- Entrar com a senha nova; confirmar que a antiga não funciona e que o mesmo link não pode ser reutilizado.
- Confirmar que uma solicitação com endereço inexistente não revela a existência de conta.

Referências: https://supabase.com/docs/guides/auth/auth-email-templates e https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail .
