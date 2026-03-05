# 🚀 Melhor Envio AI Auto-Fill

Extensão para Google Chrome que utiliza Inteligência Artificial (Mistral AI) para organizar endereços brutos e preencher automaticamente os campos de destinatário no site do Melhor Envio.

## ✨ Funcionalidades

- **Preenchimento Inteligente:** Cole um endereço bagunçado (vindo de WhatsApp, e-mail ou bloco de notas) e a IA identifica Nome, Rua, Número, Bairro, etc.
- **Botão Flutuante:** Ícone do robô integrado diretamente na página do Melhor Envio para facilitar o acesso.
- **Gerador de CPF:** Caso o endereço não contenha um CPF, a extensão gera um CPF válido para evitar erros de validação no fluxo de etiquetas.
- **Privacidade:** Suas chaves de API são armazenadas localmente no seu navegador.
- **Amigável para Impressão:** O robôzinho desaparece automaticamente ao imprimir as etiquetas.

## 🛠️ Instalação (Modo Desenvolvedor)

Como esta extensão ainda não está na Chrome Web Store, você deve instalá-la manualmente:

1. Faça o download deste repositório como um arquivo **ZIP** e extraia em uma pasta no seu computador.
2. Abra o Google Chrome e acesse `chrome://extensions/`.
3. No canto superior direito, ative a opção **Modo do desenvolvedor**.
4. Clique no botão **Carregar sem compactação**.
5. Selecione a pasta onde você extraiu os arquivos da extensão.

## ⚙️ Configuração

Para utilizar a inteligência artificial, você precisará de uma chave de API da Mistral AI (tem uma camada gratuita generosa):

1. Crie uma conta em [console.mistral.ai](https://console.mistral.ai/).
2. Gere uma nova **API Key**.
3. Clique no ícone da extensão no seu Chrome e cole a chave no campo **Mistral API Key**.
4. Escolha o modelo (recomenda-se o `mistral-small` por ser rápido e preciso).

## 📝 Licença

Este projeto está sob a licença [MIT](LICENSE). Sinta-se à vontade para usar, modificar e distribuir.

---
Desenvolvido para ajudar a comunidade de vendedores do e-commerce brasileiro. 🇧🇷
