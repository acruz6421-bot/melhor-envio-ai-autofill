// Service Worker - Garante injeção do content script mesmo em SPAs
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (
        changeInfo.status === 'complete' &&
        tab.url &&
        tab.url.includes('melhorenvio.com.br')
    ) {
        chrome.scripting.executeScript({
            target: { tabId },
            files: ['content.js']
        }).catch(() => {
            // Tab pode não ter permissão ainda (ex: página de nova aba), ignorar
        });
    }
});
