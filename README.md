# CarboMétrica — Portal do administrador

React + Vite, com dados simulados (sem ligação ao backend).

```bash
npm install
npm run dev   # http://localhost:5173
```

## Testar o ecrã de carregamento

| Endereço | O que simula |
|---|---|
| `/` | sem sessão → segue para o início de sessão |
| `/?simular=sessao` | sessão de admin válida → segue para o painel |
| `/?simular=erro` | servidor falha → mensagem e "Tentar novamente" |
| `/?simular=lento` | sessão válida com respostas lentas |
