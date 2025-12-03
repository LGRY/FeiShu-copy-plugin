// 飞书复制助手弹窗脚本
document.addEventListener('DOMContentLoaded', function() {
    // 检查当前标签页是否是飞书
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        const currentTab = tabs[0];
        const statusElement = document.getElementById('status');
        
        if (currentTab.url.includes('feishu.cn') || 
            currentTab.url.includes('larksuite.com') ||
            currentTab.url.includes('feishu.com')) {
            statusElement.className = 'status active';
            statusElement.textContent = '✓ 复制功能已启用';
        } else {
            statusElement.className = 'status inactive';
            statusElement.textContent = '⚠ 请访问飞书网站';
        }
    });
});