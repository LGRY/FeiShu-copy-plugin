// 飞书复制助手 - 内容脚本
(function () {
    'use strict';

    // 强制启用文本选择和复制
    function forceEnableCopy() {
        console.log('飞书复制助手：开始强制启用复制功能');

        // 1. 移除阻止选择和右键的事件监听器
        const events = ['selectstart', 'contextmenu', 'mousedown', 'mouseup', 'copy', 'cut', 'paste'];
        events.forEach(eventType => {
            document.addEventListener(eventType, function (e) {
                if (eventType === 'contextmenu' || eventType === 'selectstart') {
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    return true;
                }
                // 允许复制相关事件通过
                if (eventType === 'copy' || eventType === 'cut' || eventType === 'paste') {
                    e.stopPropagation();
                    return true;
                }
            }, true);
        });

        // 2. 强制覆盖CSS样式 - 针对飞书的特殊样式
        const forceStyle = document.createElement('style');
        forceStyle.id = 'feishu-copy-style';
        forceStyle.textContent = `
            *, *::before, *::after {
                -webkit-user-select: text !important;
                -moz-user-select: text !important;
                -ms-user-select: text !important;
                user-select: text !important;
                -webkit-touch-callout: default !important;
                -webkit-user-drag: auto !important;
                -khtml-user-select: text !important;
            }
            
            /* 针对飞书特定的类名和元素 */
            .doc-content, .doc-editor, .editor-content, .text-content,
            .lark-doc, .lark-editor, .suite-doc, .suite-editor,
            [class*="doc"], [class*="editor"], [class*="content"], [class*="text"],
            [class*="lark"], [class*="suite"], [class*="feishu"] {
                -webkit-user-select: text !important;
                -moz-user-select: text !important;
                -ms-user-select: text !important;
                user-select: text !important;
                pointer-events: auto !important;
            }
            
            /* 图片选择支持 */
            img, [class*="image"], [class*="img"], .docx-image {
                -webkit-user-select: auto !important;
                -moz-user-select: auto !important;
                -ms-user-select: auto !important;
                user-select: auto !important;
                -webkit-user-drag: auto !important;
                -khtml-user-drag: auto !important;
                user-drag: auto !important;
                pointer-events: auto !important;
                cursor: pointer !important;
            }
            
            /* 移除可能的遮罩层和保护层 */
            [style*="user-select: none"], 
            [style*="webkit-user-select: none"],
            .no-select, .unselectable, [unselectable],
            .copy-protect, .text-protect, .content-protect {
                -webkit-user-select: text !important;
                -moz-user-select: text !important;
                -ms-user-select: text !important;
                user-select: text !important;
                pointer-events: auto !important;
            }
            
            /* 飞书可能的保护层 */
            .lark-prevent-select, .suite-prevent-select,
            [data-prevent-select], [data-no-select] {
                -webkit-user-select: text !important;
                -moz-user-select: text !important;
                -ms-user-select: text !important;
                user-select: text !important;
            }
            
            /* 飞书图片特殊处理 */
            img[draggable="false"] {
                -webkit-user-drag: auto !important;
                -khtml-user-drag: auto !important;
                user-drag: auto !important;
                -webkit-user-select: auto !important;
                -moz-user-select: auto !important;
                user-select: auto !important;
            }
        `;
        document.head.appendChild(forceStyle);

        // 3. 移除所有阻止选择的属性（优化性能）
        function removeSelectRestrictions() {
            // 只处理可能有限制的元素，而不是所有元素
            const restrictedSelectors = [
                '[unselectable]',
                '[onselectstart]',
                '[oncontextmenu]',
                '[data-prevent-select]',
                '[data-no-select]',
                '.lark-prevent-select',
                '.suite-prevent-select',
                '.no-select',
                '.unselectable',
                'img[draggable="false"]'
            ];

            restrictedSelectors.forEach(selector => {
                try {
                    const elements = document.querySelectorAll(selector);
                    elements.forEach(el => {
                        // 移除各种禁用属性
                        el.removeAttribute('unselectable');
                        el.removeAttribute('onselectstart');
                        el.removeAttribute('oncontextmenu');
                        el.removeAttribute('ondragstart');
                        el.removeAttribute('data-prevent-select');
                        el.removeAttribute('data-no-select');

                        // 强制设置样式
                        el.style.setProperty('-webkit-user-select', 'text', 'important');
                        el.style.setProperty('-moz-user-select', 'text', 'important');
                        el.style.setProperty('user-select', 'text', 'important');
                        el.style.setProperty('pointer-events', 'auto', 'important');

                        // 移除可能的事件处理器
                        el.onselectstart = null;
                        el.oncontextmenu = null;
                        el.ondragstart = null;
                        
                        // 特别处理图片
                        if (el.tagName.toLowerCase() === 'img') {
                            el.removeAttribute('draggable');
                            el.style.setProperty('-webkit-user-drag', 'auto', 'important');
                            el.style.setProperty('-khtml-user-drag', 'auto', 'important');
                            el.style.setProperty('user-drag', 'auto', 'important');
                            
                            // 处理飞书图片特殊属性
                            if (el.src && (el.src.includes('feishu.cn') || el.src.includes('larksuite.com'))) {
                                // 确保跨域设置正确
                                el.crossOrigin = 'use-credentials';
                                // 添加alt文本如果没有
                                if (!el.alt) {
                                    el.alt = '飞书文档图片';
                                }
                            }
                        }
                    });
                } catch (e) {
                    // 忽略选择器错误
                }
            });
            
            // 处理所有图片元素
            processFeishuImages(document);
        }

        removeSelectRestrictions();

        // 4. 重写可能被劫持的方法
        if (typeof document.onselectstart !== 'undefined') {
            document.onselectstart = null;
        }
        if (typeof document.oncontextmenu !== 'undefined') {
            document.oncontextmenu = null;
        }

        // 5. 定期清理（防止动态添加的限制）- 降低频率避免卡顿
        setInterval(removeSelectRestrictions, 3000);

        console.log('飞书复制助手：强制复制功能已启用');
    }

    // 立即执行，不等待页面加载
    forceEnableCopy();

    // 页面加载完成后再次执行
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', forceEnableCopy);
    } else {
        setTimeout(forceEnableCopy, 100);
    }

    // 监听动态内容变化，持续强制启用（优化性能）
    let observerTimeout = null;
    const observer = new MutationObserver(function (mutations) {
        // 使用防抖，避免频繁触发
        if (observerTimeout) {
            clearTimeout(observerTimeout);
        }

        let shouldReapply = false;
        mutations.forEach(function (mutation) {
            if (mutation.addedNodes.length > 0) {
                // 只有当添加的节点包含文本内容时才重新应用
                for (let node of mutation.addedNodes) {
                    if (node.nodeType === 1 && (node.textContent || '').trim().length > 0) {
                        shouldReapply = true;
                        break;
                    }
                }
            }
        });

        if (shouldReapply) {
            observerTimeout = setTimeout(forceEnableCopy, 200);
        }
    });

    if (document.body) {
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class', 'unselectable', 'data-prevent-select']
        });
    } else {
        document.addEventListener('DOMContentLoaded', function () {
            observer.observe(document.body, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['style', 'class', 'unselectable', 'data-prevent-select']
            });
        });
    }

    // 添加右键菜单复制功能（支持图文混合）
    document.addEventListener('contextmenu', function (e) {
        const selection = window.getSelection();
        const selectedText = selection.toString();
        const selectedContent = getSelectedContent(selection);

        if ((selectedText && selectedText.trim().length > 0) || selectedContent.hasImages) {
            // 阻止默认右键菜单
            e.preventDefault();
            e.stopPropagation();

            // 创建自定义右键菜单
            createCustomContextMenu(e.pageX, e.pageY, selectedText, selectedContent);
        }
    }, true);

    // 获取选中内容（包括图片）
    function getSelectedContent(selection) {
        const result = {
            text: '',
            html: '',
            hasImages: false,
            images: [],
            formattedText: ''
        };

        if (selection.rangeCount === 0) {
            return result;
        }

        const range = selection.getRangeAt(0);
        const fragment = range.cloneContents();
        
        // 创建临时容器来处理内容
        const tempDiv = document.createElement('div');
        tempDiv.appendChild(fragment);
        
        // 获取纯文本
        result.text = selection.toString();
        
        // 获取并优化HTML内容
        result.html = enhanceHtmlContent(tempDiv.innerHTML);
        
        // 检查是否包含图片
        const images = tempDiv.querySelectorAll('img');
        result.hasImages = images.length > 0;
        
        // 处理图片信息
        images.forEach((img, index) => {
            const imageInfo = {
                src: img.src,
                alt: img.alt || `图片${index + 1}`,
                width: img.width || 'auto',
                height: img.height || 'auto',
                xpath: getXPath(img)
            };
            result.images.push(imageInfo);
        });
        
        // 生成格式化的文本（图文混合）
        result.formattedText = generateFormattedText(tempDiv);
        
        return result;
    }

    // 增强HTML内容，保持更多格式信息
    function enhanceHtmlContent(originalHtml) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = originalHtml;
        
        // 处理所有元素，添加必要的样式信息
        const allElements = tempDiv.querySelectorAll('*');
        allElements.forEach(element => {
            const computedStyle = window.getComputedStyle(element);
            
            // 保持重要的样式信息
            const styleMap = new Map();
            
            // 字体相关
            if (computedStyle.fontWeight !== '400' && computedStyle.fontWeight !== 'normal') {
                styleMap.set('font-weight', computedStyle.fontWeight);
            }
            if (computedStyle.fontStyle !== 'normal') {
                styleMap.set('font-style', computedStyle.fontStyle);
            }
            if (computedStyle.textDecoration !== 'none') {
                styleMap.set('text-decoration', computedStyle.textDecoration);
            }
            
            // 颜色
            const color = computedStyle.color;
            if (color && color !== 'rgb(0, 0, 0)' && color !== 'rgba(0, 0, 0, 1)') {
                styleMap.set('color', color);
            }
            
            const backgroundColor = computedStyle.backgroundColor;
            if (backgroundColor && backgroundColor !== 'rgba(0, 0, 0, 0)' && backgroundColor !== 'transparent') {
                styleMap.set('background-color', backgroundColor);
            }
            
            // 文本对齐
            const textAlign = computedStyle.textAlign;
            if (textAlign && textAlign !== 'start' && textAlign !== 'left') {
                styleMap.set('text-align', textAlign);
            }
            
            // 构建样式字符串
            if (styleMap.size > 0) {
                const styleArray = Array.from(styleMap.entries()).map(([key, value]) => `${key}: ${value}`);
                element.style.cssText = styleArray.join('; ');
            }
        });
        
        return tempDiv.innerHTML;
    }

    // 获取元素的XPath
    function getXPath(element) {
        if (!element) return '';
        
        if (element.id) {
            return `//*[@id="${element.id}"]`;
        }
        
        const parts = [];
        let current = element;
        
        while (current && current.nodeType === Node.ELEMENT_NODE) {
            let index = 1;
            let sibling = current.previousSibling;
            
            while (sibling) {
                if (sibling.nodeType === Node.ELEMENT_NODE && sibling.nodeName === current.nodeName) {
                    index++;
                }
                sibling = sibling.previousSibling;
            }
            
            const tagName = current.nodeName.toLowerCase();
            const part = index > 1 ? `${tagName}[${index}]` : tagName;
            parts.unshift(part);
            
            current = current.parentNode;
        }
        
        return parts.length ? '/' + parts.join('/') : '';
    }

    // 生成格式化文本（保持原文格式，图片用占位符表示）
    function generateFormattedText(container) {
        let result = '';
        const walker = document.createTreeWalker(
            container,
            NodeFilter.SHOW_ALL,
            null,
            false
        );
        
        let node;
        while (node = walker.nextNode()) {
            if (node.nodeType === Node.TEXT_NODE) {
                result += node.textContent;
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const tagName = node.tagName.toLowerCase();
                
                switch (tagName) {
                    case 'img':
                        const alt = node.alt || '图片';
                        const src = node.src;
                        result += `[${alt}](${src})`;
                        break;
                    case 'br':
                        result += '\n';
                        break;
                    case 'p':
                    case 'div':
                        if (node === walker.currentNode && node.previousSibling) {
                            result += '\n';
                        }
                        break;
                    case 'h1':
                    case 'h2':
                    case 'h3':
                    case 'h4':
                    case 'h5':
                    case 'h6':
                        result += '\n# ';
                        break;
                    case 'strong':
                    case 'b':
                        result += '**';
                        break;
                    case 'em':
                    case 'i':
                        result += '*';
                        break;
                    case 'li':
                        result += '\n• ';
                        break;
                }
            }
        }
        
        return result.trim();
    }

    // 创建自定义右键菜单
    function createCustomContextMenu(x, y, text, selectedContent) {
        // 移除已存在的菜单
        const existingMenu = document.getElementById('feishu-copy-menu');
        if (existingMenu) {
            existingMenu.remove();
        }

        const menu = document.createElement('div');
        menu.id = 'feishu-copy-menu';
        menu.style.cssText = `
            position: absolute;
            left: ${x}px;
            top: ${y}px;
            background: white;
            border: 1px solid #ccc;
            border-radius: 6px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 999999;
            min-width: 160px;
            font-size: 14px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        `;

        const copyItem = document.createElement('div');
        copyItem.textContent = '📋 复制文本';
        copyItem.style.cssText = `
            padding: 10px 14px;
            cursor: pointer;
            border-bottom: 1px solid #f0f0f0;
            transition: background-color 0.2s;
        `;

        const copyCleanItem = document.createElement('div');
        copyCleanItem.textContent = '✨ 复制清洁版本';
        copyCleanItem.style.cssText = `
            padding: 10px 14px;
            cursor: pointer;
            border-bottom: 1px solid #f0f0f0;
            transition: background-color 0.2s;
        `;

        const copySuperCleanItem = document.createElement('div');
        copySuperCleanItem.textContent = '🚀 超级清洁版本';
        copySuperCleanItem.style.cssText = `
            padding: 10px 14px;
            cursor: pointer;
            ${selectedContent.hasImages ? 'border-bottom: 1px solid #f0f0f0;' : ''}
            transition: background-color 0.2s;
        `;

        // 如果包含图片，添加图文混合复制选项
        let copyRichItem = null;
        let copyMarkdownItem = null;
        if (selectedContent.hasImages) {
            copyRichItem = document.createElement('div');
            copyRichItem.textContent = '🖼️ 复制图文混合';
            copyRichItem.style.cssText = `
                padding: 10px 14px;
                cursor: pointer;
                border-bottom: 1px solid #f0f0f0;
                transition: background-color 0.2s;
            `;

            copyMarkdownItem = document.createElement('div');
            copyMarkdownItem.textContent = '📝 复制Markdown格式';
            copyMarkdownItem.style.cssText = `
                padding: 10px 14px;
                cursor: pointer;
                transition: background-color 0.2s;
            `;
        }

        // 悬停效果
        const allItems = [copyItem, copyCleanItem, copySuperCleanItem];
        if (copyRichItem) allItems.push(copyRichItem);
        if (copyMarkdownItem) allItems.push(copyMarkdownItem);
        
        allItems.forEach(item => {
            item.addEventListener('mouseenter', function () {
                this.style.backgroundColor = '#f5f5f5';
            });
            item.addEventListener('mouseleave', function () {
                this.style.backgroundColor = 'transparent';
            });
        });

        // 复制原文本
        copyItem.addEventListener('click', function () {
            navigator.clipboard.writeText(text).then(() => {
                showCopyNotification('复制成功');
                menu.remove();
            }).catch(() => {
                fallbackCopy(text);
                menu.remove();
            });
        });

        // 复制清洁版本
        copyCleanItem.addEventListener('click', function () {
            const cleanText = cleanTextForCopy(text);
            navigator.clipboard.writeText(cleanText).then(() => {
                showCopyNotification('清洁版本已复制');
                menu.remove();
            }).catch(() => {
                fallbackCopy(cleanText);
                menu.remove();
            });
        });

        // 复制超级清洁版本
        copySuperCleanItem.addEventListener('click', function () {
            const superCleanText = superCleanTextForCopy(text);
            navigator.clipboard.writeText(superCleanText).then(() => {
                showCopyNotification('超级清洁版本已复制');
                menu.remove();
            }).catch(() => {
                fallbackCopy(superCleanText);
                menu.remove();
            });
        });

        // 复制图文混合
        if (copyRichItem) {
            copyRichItem.addEventListener('click', async function () {
                try {
                    showCopyNotification('正在处理图片...');
                    await copyRichContent(selectedContent);
                    showCopyNotification('图文内容已复制');
                    menu.remove();
                } catch (error) {
                    console.log('图文复制失败，尝试备用方案:', error);
                    try {
                        await fallbackRichCopy(selectedContent);
                        menu.remove();
                    } catch (fallbackError) {
                        showCopyNotification('图片复制失败，已复制文本');
                        fallbackCopy(selectedContent.formattedText);
                        menu.remove();
                    }
                }
            });
        }

        // 复制Markdown格式
        if (copyMarkdownItem) {
            copyMarkdownItem.addEventListener('click', function () {
                const markdownText = generateMarkdownContent(selectedContent);
                navigator.clipboard.writeText(markdownText).then(() => {
                    showCopyNotification('Markdown格式已复制');
                    menu.remove();
                }).catch(() => {
                    fallbackCopy(markdownText);
                    menu.remove();
                });
            });
        }

        menu.appendChild(copyItem);
        menu.appendChild(copyCleanItem);
        menu.appendChild(copySuperCleanItem);
        if (copyRichItem) menu.appendChild(copyRichItem);
        if (copyMarkdownItem) menu.appendChild(copyMarkdownItem);
        document.body.appendChild(menu);

        // 点击其他地方关闭菜单
        setTimeout(() => {
            const closeHandler = (e) => {
                if (!menu.contains(e.target)) {
                    menu.remove();
                    document.removeEventListener('click', closeHandler);
                    document.removeEventListener('contextmenu', closeHandler);
                }
            };
            document.addEventListener('click', closeHandler);
            document.addEventListener('contextmenu', closeHandler);
        }, 100);

        // 确保菜单不会超出屏幕边界
        setTimeout(() => {
            const rect = menu.getBoundingClientRect();
            if (rect.right > window.innerWidth) {
                menu.style.left = (x - rect.width) + 'px';
            }
            if (rect.bottom > window.innerHeight) {
                menu.style.top = (y - rect.height) + 'px';
            }
        }, 10);
    }

    // 添加双击复制功能
    document.addEventListener('dblclick', function (e) {
        const target = e.target;
        const text = target.textContent || target.innerText;
        if (text && text.trim().length > 0) {
            // 尝试选择文本
            const range = document.createRange();
            range.selectNodeContents(target);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);

            // 复制到剪贴板
            try {
                navigator.clipboard.writeText(text).then(() => {
                    console.log('文本已复制到剪贴板');
                    showCopyNotification('复制成功');
                }).catch(() => {
                    document.execCommand('copy');
                    showCopyNotification('复制成功');
                });
            } catch (err) {
                console.log('复制失败:', err);
            }
        }
    });

    // 强制拦截并处理复制操作
    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey && (e.keyCode === 67 || e.key === 'c' || e.key === 'C')) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();

            const selection = window.getSelection();
            let textToCopy = selection.toString();

            if (!textToCopy || textToCopy.length === 0) {
                const activeElement = document.activeElement;
                if (activeElement && (activeElement.textContent || activeElement.innerText)) {
                    textToCopy = activeElement.textContent || activeElement.innerText;
                }
            }

            if (textToCopy && textToCopy.trim().length > 0) {
                forceCopyText(textToCopy);
            }

            return false;
        }
    }, true);

    // 强制复制文本的函数
    async function forceCopyText(text) {
        const selection = window.getSelection();
        const selectedContent = getSelectedContent(selection);
        
        // 如果有选中的内容且包含图片，尝试图文混合复制
        if (selectedContent.hasImages && selectedContent.html) {
            try {
                showCopyNotification('正在处理图片...');
                await copyRichContent(selectedContent);
                showCopyNotification('图文内容已复制');
            } catch (error) {
                console.log('图文复制失败，回退到文本复制:', error);
                // 如果图文复制失败，回退到文本复制
                const cleanText = cleanTextForCopy(text);
                fallbackCopy(cleanText);
            }
        } else {
            const cleanText = cleanTextForCopy(text);

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(cleanText).then(() => {
                    showCopyNotification('复制成功');
                    console.log('使用 Clipboard API 复制成功');
                }).catch(() => {
                    fallbackCopy(cleanText);
                });
            } else {
                fallbackCopy(cleanText);
            }
        }
    }

    // 飞书专用的文本清洁函数
    function cleanTextForCopy(text) {
        let cleanText = text;

        // 1. 移除飞书可能的追踪字符
        cleanText = cleanText.replace(/[\u200B-\u200D\uFEFF]/g, ''); // 零宽字符
        cleanText = cleanText.replace(/[\u2060-\u206F]/g, ''); // 通用标点符号
        cleanText = cleanText.replace(/[\u180E]/g, ''); // 蒙古文分隔符
        cleanText = cleanText.replace(/[\uFE00-\uFE0F]/g, ''); // 变体选择符

        // 2. 移除文本方向控制字符
        cleanText = cleanText.replace(/[\u202A-\u202E]/g, '');
        cleanText = cleanText.replace(/[\u2066-\u2069]/g, '');
        cleanText = cleanText.replace(/[\u061C]/g, '');

        // 3. 移除可能的追踪标记
        cleanText = cleanText.replace(/[\u034F]/g, '');
        cleanText = cleanText.replace(/[\u115F\u1160]/g, '');
        cleanText = cleanText.replace(/[\u17B4\u17B5]/g, '');

        // 4. 标准化Unicode字符（保留中文标点）
        cleanText = cleanText.normalize('NFC');

        // 5. 移除HTML实体
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = cleanText;
        cleanText = tempDiv.textContent || tempDiv.innerText || cleanText;

        // 6. 标准化空白字符，保留格式
        cleanText = cleanText.replace(/^[ \t]+|[ \t]+$/gm, '');
        cleanText = cleanText.replace(/\r\n/g, '\n');
        cleanText = cleanText.replace(/\r/g, '\n');

        // 7. 清理控制字符
        cleanText = cleanText.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

        return cleanText;
    }

    // 超级清洁版本
    function superCleanTextForCopy(text) {
        let cleanText = cleanTextForCopy(text);

        // 通过textarea重新输入来清除隐藏标记
        const textarea = document.createElement('textarea');
        textarea.value = cleanText;
        document.body.appendChild(textarea);
        textarea.select();
        cleanText = textarea.value;
        document.body.removeChild(textarea);

        // 字符级别过滤
        const chars = [];
        for (let i = 0; i < cleanText.length; i++) {
            const char = cleanText.charAt(i);
            if (char.match(/[\u0020-\u007E\u4e00-\u9fff\u3400-\u4dbf\uff00-\uffef\u3000-\u303f\u2000-\u206f\n\r\t]/)) {
                chars.push(char);
            }
        }
        cleanText = chars.join('');

        return cleanText;
    }

    // 备用复制方法
    function fallbackCopy(text) {
        try {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            textArea.style.opacity = '0';
            textArea.style.pointerEvents = 'none';
            document.body.appendChild(textArea);

            textArea.focus();
            textArea.select();
            textArea.setSelectionRange(0, text.length);

            const successful = document.execCommand('copy');
            document.body.removeChild(textArea);

            if (successful) {
                showCopyNotification('复制成功');
                console.log('使用 execCommand 复制成功');
            } else {
                manualCopy(text);
            }
        } catch (err) {
            console.log('execCommand 复制失败:', err);
            manualCopy(text);
        }
    }

    // 手动复制方法
    function manualCopy(text) {
        try {
            const clipboardData = new DataTransfer();
            clipboardData.setData('text/plain', text);

            const clipboardEvent = new ClipboardEvent('copy', {
                clipboardData: clipboardData,
                bubbles: true,
                cancelable: true
            });

            document.dispatchEvent(clipboardEvent);
            showCopyNotification('复制成功');
            console.log('使用手动事件复制成功');
        } catch (err) {
            console.log('手动复制失败:', err);
            showTextModal(text);
        }
    }

    // 显示文本模态框
    function showTextModal(text) {
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            z-index: 999999;
            display: flex;
            justify-content: center;
            align-items: center;
        `;

        const content = document.createElement('div');
        content.style.cssText = `
            background: white;
            padding: 20px;
            border-radius: 8px;
            max-width: 80%;
            max-height: 80%;
            overflow: auto;
        `;

        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.cssText = `
            width: 100%;
            height: 200px;
            margin-bottom: 10px;
            font-family: monospace;
        `;

        const closeBtn = document.createElement('button');
        closeBtn.textContent = '关闭';
        closeBtn.style.cssText = `
            padding: 8px 16px;
            background: #1f883d;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
        `;

        closeBtn.onclick = () => modal.remove();
        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };

        content.appendChild(document.createTextNode('复制失败，请手动选择以下文本：'));
        content.appendChild(document.createElement('br'));
        content.appendChild(textarea);
        content.appendChild(closeBtn);
        modal.appendChild(content);
        document.body.appendChild(modal);

        setTimeout(() => {
            textarea.focus();
            textarea.select();
        }, 100);
    }

    // 显示复制成功提示（在选中文本旁边）
    function showCopyNotification(message) {
        const selection = window.getSelection();
        let x = 20, y = 20;

        if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                x = rect.right + 10;
                y = rect.top;

                if (x + 120 > window.innerWidth) {
                    x = rect.left - 130;
                }
                if (y < 10) {
                    y = 10;
                }
                if (y + 40 > window.innerHeight) {
                    y = window.innerHeight - 50;
                }
            }
        }

        const notification = document.createElement('div');
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            background: #1f883d;
            color: white;
            padding: 8px 12px;
            border-radius: 4px;
            z-index: 10000;
            font-size: 12px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            pointer-events: none;
            white-space: nowrap;
        `;
        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 1500);
    }

    // 复制图文混合内容
    async function copyRichContent(selectedContent) {
        try {
            // 处理HTML内容，转换图片为Base64
            const processedHtml = await processImagesForCopy(selectedContent.html);
            
            const clipboardItems = [];
            
            // 创建多格式剪贴板项
            const htmlBlob = new Blob([processedHtml], { type: 'text/html' });
            const textBlob = new Blob([selectedContent.formattedText], { type: 'text/plain' });
            
            // 尝试创建 ClipboardItem
            if (window.ClipboardItem) {
                clipboardItems.push(new ClipboardItem({
                    'text/html': htmlBlob,
                    'text/plain': textBlob
                }));
                
                await navigator.clipboard.write(clipboardItems);
                console.log('图文混合内容复制成功');
            } else {
                throw new Error('ClipboardItem not supported');
            }
        } catch (error) {
            console.log('图文混合复制失败，尝试备用方案:', error);
            throw error;
        }
    }

    // 备用图文复制方法
    async function fallbackRichCopy(selectedContent) {
        try {
            // 处理HTML内容，转换图片为Base64
            const processedHtml = await processImagesForCopy(selectedContent.html);
            
            // 创建一个隐藏的可编辑元素
            const hiddenDiv = document.createElement('div');
            hiddenDiv.contentEditable = true;
            hiddenDiv.innerHTML = processedHtml;
            hiddenDiv.style.cssText = `
                position: absolute;
                left: -9999px;
                top: -9999px;
                opacity: 0;
                pointer-events: none;
                width: 1px;
                height: 1px;
                overflow: hidden;
            `;
            
            document.body.appendChild(hiddenDiv);
            
            // 等待图片加载
            const images = hiddenDiv.querySelectorAll('img');
            if (images.length > 0) {
                await waitForImagesLoad(images);
            }
            
            // 选择内容
            const range = document.createRange();
            range.selectNodeContents(hiddenDiv);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            
            // 执行复制命令
            const successful = document.execCommand('copy');
            
            // 清理
            document.body.removeChild(hiddenDiv);
            selection.removeAllRanges();
            
            if (successful) {
                showCopyNotification('图文内容已复制');
                console.log('使用 execCommand 复制图文内容成功');
            } else {
                throw new Error('execCommand 复制失败');
            }
        } catch (error) {
            console.log('备用图文复制失败:', error);
            // 最后回退到纯文本
            fallbackCopy(selectedContent.formattedText);
        }
    }

    // 生成Markdown格式内容
    function generateMarkdownContent(selectedContent) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = selectedContent.html;
        
        let markdown = '';
        const walker = document.createTreeWalker(
            tempDiv,
            NodeFilter.SHOW_ALL,
            null,
            false
        );
        
        let node;
        let inStrong = false;
        let inEm = false;
        let listLevel = 0;
        
        while (node = walker.nextNode()) {
            if (node.nodeType === Node.TEXT_NODE) {
                let text = node.textContent;
                if (inStrong) text = `**${text}**`;
                if (inEm) text = `*${text}*`;
                markdown += text;
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const tagName = node.tagName.toLowerCase();
                
                switch (tagName) {
                    case 'img':
                        const alt = node.alt || '图片';
                        let src = node.src;
                        
                        // 处理飞书图片链接
                        if (src.includes('feishu.cn') || src.includes('larksuite.com')) {
                            // 尝试转换为更稳定的链接格式
                            src = convertFeishuImageUrl(src, node);
                        }
                        
                        markdown += `![${alt}](${src})`;
                        break;
                    case 'br':
                        markdown += '  \n';
                        break;
                    case 'p':
                        if (walker.currentNode.previousSibling) {
                            markdown += '\n\n';
                        }
                        break;
                    case 'div':
                        if (walker.currentNode.previousSibling && 
                            walker.currentNode.previousSibling.nodeType === Node.ELEMENT_NODE) {
                            markdown += '\n';
                        }
                        break;
                    case 'h1':
                        markdown += '\n# ';
                        break;
                    case 'h2':
                        markdown += '\n## ';
                        break;
                    case 'h3':
                        markdown += '\n### ';
                        break;
                    case 'h4':
                        markdown += '\n#### ';
                        break;
                    case 'h5':
                        markdown += '\n##### ';
                        break;
                    case 'h6':
                        markdown += '\n###### ';
                        break;
                    case 'strong':
                    case 'b':
                        inStrong = true;
                        break;
                    case 'em':
                    case 'i':
                        inEm = true;
                        break;
                    case 'ul':
                        listLevel++;
                        break;
                    case 'ol':
                        listLevel++;
                        break;
                    case 'li':
                        const indent = '  '.repeat(Math.max(0, listLevel - 1));
                        markdown += `\n${indent}- `;
                        break;
                    case 'blockquote':
                        markdown += '\n> ';
                        break;
                    case 'code':
                        if (node.parentElement && node.parentElement.tagName.toLowerCase() === 'pre') {
                            markdown += '\n```\n';
                        } else {
                            markdown += '`';
                        }
                        break;
                    case 'pre':
                        markdown += '\n```\n';
                        break;
                }
                
                // 处理闭合标签
                if (node.nodeName && walker.currentNode === node) {
                    switch (tagName) {
                        case 'strong':
                        case 'b':
                            inStrong = false;
                            break;
                        case 'em':
                        case 'i':
                            inEm = false;
                            break;
                        case 'ul':
                        case 'ol':
                            listLevel--;
                            break;
                        case 'code':
                            if (node.parentElement && node.parentElement.tagName.toLowerCase() === 'pre') {
                                markdown += '\n```\n';
                            } else {
                                markdown += '`';
                            }
                            break;
                        case 'pre':
                            markdown += '\n```\n';
                            break;
                        case 'h1':
                        case 'h2':
                        case 'h3':
                        case 'h4':
                        case 'h5':
                        case 'h6':
                            markdown += '\n';
                            break;
                    }
                }
            }
        }
        
        return markdown.trim();
    }

    // 转换飞书图片URL为更稳定的格式
    function convertFeishuImageUrl(originalUrl, imgElement) {
        try {
            const url = new URL(originalUrl);
            
            // 提取关键参数
            const params = new URLSearchParams(url.search);
            const mountNodeToken = params.get('mount_node_token');
            const width = params.get('width') || imgElement.width || 'auto';
            const height = params.get('height') || imgElement.height || 'auto';
            
            // 如果有必要的参数，构建更稳定的URL
            if (mountNodeToken) {
                return `${url.origin}${url.pathname}?mount_node_token=${mountNodeToken}&width=${width}&height=${height}`;
            }
            
            // 如果无法优化，返回原URL
            return originalUrl;
        } catch (error) {
            console.log('URL转换失败，使用原URL:', error);
            return originalUrl;
        }
    }

    // 改进的图片处理 - 针对飞书图片的特殊处理
    function processFeishuImages(container) {
        const images = container.querySelectorAll('img');
        
        images.forEach((img, index) => {
            // 确保图片可见性
            img.style.removeProperty('user-select');
            img.style.removeProperty('pointer-events');
            img.removeAttribute('draggable');
            img.removeAttribute('oncontextmenu');
            img.removeAttribute('onselectstart');
            img.removeAttribute('ondragstart');
            
            // 处理跨域图片
            if (img.crossOrigin !== 'anonymous') {
                img.crossOrigin = 'use-credentials';
            }
            
            // 添加备用文本
            if (!img.alt) {
                img.alt = `飞书文档图片 ${index + 1}`;
            }
            
            // 尝试预加载图片以确保可复制性
            const tempImg = new Image();
            tempImg.crossOrigin = 'use-credentials';
            tempImg.src = img.src;
            tempImg.onload = function() {
                console.log(`图片 ${index + 1} 加载成功`);
            };
            tempImg.onerror = function() {
                console.log(`图片 ${index + 1} 加载失败，使用备用方案`);
                // 可以在这里添加备用图片处理
            };
        });
        
        return images;
    }

    // 处理图片转换为Base64格式用于复制
    async function processImagesForCopy(html) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        const images = tempDiv.querySelectorAll('img');
        
        if (images.length === 0) {
            return html;
        }
        
        console.log(`处理 ${images.length} 张图片...`);
        
        for (let img of images) {
            try {
                // 尝试将图片转换为Base64
                const base64 = await convertImageToBase64(img);
                if (base64) {
                    img.src = base64;
                    img.crossOrigin = null; // 移除跨域属性
                    console.log('图片转换成功');
                } else {
                    // 如果转换失败，使用占位符
                    img.src = createImagePlaceholder(img);
                    console.log('使用图片占位符');
                }
            } catch (error) {
                console.log('图片处理失败:', error);
                // 使用占位符
                img.src = createImagePlaceholder(img);
            }
        }
        
        return tempDiv.innerHTML;
    }

    // 将图片转换为Base64
    function convertImageToBase64(imgElement) {
        return new Promise((resolve) => {
            try {
                // 首先尝试直接从现有图片获取数据
                if (imgElement.complete && imgElement.naturalWidth > 0) {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    
                    canvas.width = imgElement.naturalWidth || imgElement.width || 300;
                    canvas.height = imgElement.naturalHeight || imgElement.height || 200;
                    
                    try {
                        ctx.drawImage(imgElement, 0, 0);
                        const dataURL = canvas.toDataURL('image/png', 0.8);
                        resolve(dataURL);
                        return;
                    } catch (canvasError) {
                        console.log('直接Canvas转换失败，尝试其他方案:', canvasError);
                    }
                }
                
                // 创建新的图片元素尝试多种跨域策略
                const strategies = [
                    { crossOrigin: 'use-credentials' },
                    { crossOrigin: 'anonymous' },
                    { crossOrigin: null },
                    { proxy: true }
                ];
                
                let currentStrategy = 0;
                
                const tryNextStrategy = () => {
                    if (currentStrategy >= strategies.length) {
                        console.log('所有策略失败，使用占位符');
                        resolve(null);
                        return;
                    }
                    
                    const strategy = strategies[currentStrategy++];
                    const img = new Image();
                    
                    img.onload = function() {
                        try {
                            const canvas = document.createElement('canvas');
                            const ctx = canvas.getContext('2d');
                            
                            canvas.width = this.naturalWidth || this.width || 300;
                            canvas.height = this.naturalHeight || this.height || 200;
                            
                            ctx.drawImage(this, 0, 0);
                            const dataURL = canvas.toDataURL('image/png', 0.8);
                            resolve(dataURL);
                        } catch (canvasError) {
                            console.log(`策略 ${currentStrategy} Canvas转换失败:`, canvasError);
                            tryNextStrategy();
                        }
                    };
                    
                    img.onerror = function() {
                        console.log(`策略 ${currentStrategy} 图片加载失败`);
                        tryNextStrategy();
                    };
                    
                    // 应用当前策略
                    if (strategy.crossOrigin !== undefined) {
                        img.crossOrigin = strategy.crossOrigin;
                    }
                    
                    let imgSrc = imgElement.src;
                    
                    // 尝试代理策略
                    if (strategy.proxy) {
                        // 对于飞书图片，尝试构造更兼容的URL
                        if (imgSrc.includes('feishu.cn') || imgSrc.includes('larksuite.com')) {
                            // 尝试移除一些可能导致跨域问题的参数
                            try {
                                const url = new URL(imgSrc);
                                url.searchParams.delete('policy');
                                url.searchParams.delete('fallback_source');
                                imgSrc = url.toString();
                            } catch (urlError) {
                                console.log('URL处理失败:', urlError);
                            }
                        }
                    }
                    
                    img.src = imgSrc;
                    
                    // 超时处理
                    setTimeout(() => {
                        if (!img.complete) {
                            tryNextStrategy();
                        }
                    }, 2000);
                };
                
                tryNextStrategy();
                
            } catch (error) {
                console.log('图片转换异常:', error);
                resolve(null);
            }
        });
    }

    // 创建图片占位符
    function createImagePlaceholder(imgElement) {
        const alt = imgElement.alt || '图片';
        const width = imgElement.width || 300;
        const height = imgElement.height || 200;
        
        // 创建SVG占位符
        const svg = `
            <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
                <rect width="100%" height="100%" fill="#f0f0f0" stroke="#ccc" stroke-width="2"/>
                <text x="50%" y="50%" text-anchor="middle" dy=".3em" font-family="Arial, sans-serif" font-size="16" fill="#666">
                    ${alt}
                </text>
            </svg>
        `;
        
        return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
    }

    // 等待图片加载完成
    function waitForImagesLoad(images) {
        return new Promise((resolve) => {
            let loadedCount = 0;
            const totalImages = images.length;
            
            if (totalImages === 0) {
                resolve();
                return;
            }
            
            const checkComplete = () => {
                loadedCount++;
                if (loadedCount >= totalImages) {
                    resolve();
                }
            };
            
            Array.from(images).forEach(img => {
                if (img.complete && img.naturalWidth > 0) {
                    checkComplete();
                } else {
                    img.onload = checkComplete;
                    img.onerror = checkComplete;
                    
                    // 超时处理
                    setTimeout(checkComplete, 2000);
                }
            });
        });
    }

})();