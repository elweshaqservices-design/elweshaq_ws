import TelegramBot from 'node-telegram-bot-api';
import axios from 'axios';
import fs from 'fs';
import { EventEmitter } from 'events';

EventEmitter.defaultMaxListeners = 500;

const token = process.env.TELEGRAM_BOT_TOKEN;

let bot = null;

if (!token) {
  console.log('⚠️  TELEGRAM_BOT_TOKEN not found. Telegram bot is disabled.');
  console.log('💡 To enable the bot, add TELEGRAM_BOT_TOKEN to your secrets.');
} else {
  bot = new TelegramBot(token, { polling: true });

  const API_BASE_URL = process.env.REPLIT_DOMAINS ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` : 'http://localhost:5000';

  const userSessions = new Map();
  const sessionWatchers = new Map();

  const welcomeMessage = `
┏━━━━━━━━━━━━━━━━━━━━┓
┃  𝗲𝗹𝘄𝗲𝘀𝗵𝗮𝗾  ┃
┗━━━━━━━━━━━━━━━━━━━━┛

مرحباً بك في بوت ربط الواتساب 📱

يمكنك ربط حساب واتساب الخاص بك والحصول على ملف الجلسة بسهولة.

اختر طريقة الربط:
`;

  const mainKeyboard = {
    reply_markup: {
      inline_keyboard: [
        [
          { text: '🔑 Pair Code', callback_data: 'method_pair' },
          { text: '📱 QR Code', callback_data: 'method_qr' }
        ],
        [
          { text: 'ℹ️ المساعدة', callback_data: 'help' }
        ]
      ]
    }
  };

  function watchSessionFile(phoneNumber, chatId) {
    const sessionDir = `./${phoneNumber}`;
    const credsPath = `${sessionDir}/creds.json`;
    
    let checkCount = 0;
    const maxChecks = 40;
    
    const intervalId = setInterval(async () => {
      checkCount++;
      
      try {
        if (fs.existsSync(credsPath)) {
          clearInterval(intervalId);
          sessionWatchers.delete(chatId);
          
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          if (fs.existsSync(credsPath)) {
            const buffer = fs.readFileSync(credsPath);
            
            await bot.sendDocument(chatId, buffer, {
              filename: 'creds.json',
              caption: `
┏━━━━━━━━━━━━━━━━━━━━┓
┃  𝗦𝗲𝘀𝘀𝗶𝗼𝗻 𝗙𝗶𝗹𝗲  ┃
┗━━━━━━━━━━━━━━━━━━━━┛

✅ تم الربط بنجاح!
🔐 احتفظ بهذا الملف في مكان آمن

📱 رقم الهاتف: ${phoneNumber}

💡 الملف تم إرساله أيضاً على واتساب
`,
              reply_markup: {
                inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
              }
            });
            
            userSessions.delete(chatId);
          }
        }
        
        if (checkCount >= maxChecks) {
          clearInterval(intervalId);
          sessionWatchers.delete(chatId);
          
          await bot.sendMessage(chatId, '⚠️ انتهت المهلة. لم يتم استلام ملف الجلسة. تأكد من إكمال عملية الربط في الواتساب.', {
            reply_markup: {
              inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
            }
          });
        }
        
      } catch (error) {
        console.error('Error watching session file:', error);
      }
    }, 3000);
    
    sessionWatchers.set(chatId, intervalId);
  }

  bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    userSessions.delete(chatId);
    
    const existingWatcher = sessionWatchers.get(chatId);
    if (existingWatcher) {
      clearInterval(existingWatcher);
      sessionWatchers.delete(chatId);
    }
    
    bot.sendMessage(chatId, welcomeMessage, mainKeyboard);
  });

  bot.on('callback_query', async (callbackQuery) => {
    const message = callbackQuery.message;
    const chatId = message.chat.id;
    const data = callbackQuery.data;

    try {
      if (data === 'method_pair') {
        await bot.answerCallbackQuery(callbackQuery.id);
        
        const msg = `
┏━━━━━━━━━━━━━━━━━━━━┓
┃  𝗣𝗮𝗶𝗿 𝗖𝗼𝗱𝗲  ┃
┗━━━━━━━━━━━━━━━━━━━━┛

أرسل رقم الواتساب مع كود الدولة
مثال: 201012345678
`;
        
        userSessions.set(chatId, { method: 'pair', step: 'waiting_phone' });
        
        await bot.sendMessage(chatId, msg, {
          reply_markup: {
            inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
          }
        });
        
      } else if (data === 'method_qr') {
        await bot.answerCallbackQuery(callbackQuery.id, { text: '⏳ جاري إنشاء QR Code...' });
        
        const loadingMsg = await bot.sendMessage(chatId, '⏳ جاري إنشاء QR Code...');
        
        try {
          const response = await axios.get(`${API_BASE_URL}/qr`);
          
          if (response.data.qr) {
            const base64Data = response.data.qr.replace(/^data:image\/png;base64,/, '');
            const buffer = Buffer.from(base64Data, 'base64');
            
            const qrMsg = `
┏━━━━━━━━━━━━━━━━━━━━┓
┃  𝗤𝗥 𝗖𝗼𝗱𝗲  ┃
┗━━━━━━━━━━━━━━━━━━━━┛

📱 امسح هذا الكود بالواتساب:

1. افتح واتساب على هاتفك
2. اذهب إلى الإعدادات
3. اختر الأجهزة المرتبطة
4. اضغط على "ربط جهاز"
5. امسح الكود أدناه

⏰ سيتم إرسال الملف تلقائياً بعد الربط
`;
            
            await bot.deleteMessage(chatId, loadingMsg.message_id);
            
            await bot.sendPhoto(chatId, buffer, {
              caption: qrMsg,
              reply_markup: {
                inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
              }
            });
            
          } else {
            await bot.editMessageText('❌ فشل في إنشاء QR Code. حاول مرة أخرى.', {
              chat_id: chatId,
              message_id: loadingMsg.message_id,
              reply_markup: {
                inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
              }
            });
          }
        } catch (error) {
          console.error('QR Error:', error);
          await bot.editMessageText('❌ حدث خطأ. حاول مرة أخرى لاحقاً.', {
            chat_id: chatId,
            message_id: loadingMsg.message_id,
            reply_markup: {
              inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
            }
          });
        }
        
      } else if (data === 'help') {
        await bot.answerCallbackQuery(callbackQuery.id);
        
        const helpMsg = `
┏━━━━━━━━━━━━━━━━━━━━┓
┃  𝗛𝗲𝗹𝗽  ┃
┗━━━━━━━━━━━━━━━━━━━━┛

📖 كيفية الاستخدام:

1️⃣ اختر طريقة الربط:
   • Pair Code: أدخل رقم الهاتف
   • QR Code: امسح الكود

2️⃣ أكمل عملية الربط في الواتساب

3️⃣ سيتم إرسال ملف الجلسة تلقائياً:
   • على واتساب نفسه
   • على تيليجرام أيضاً

⚠️ ملاحظات:
• احتفظ بملف الجلسة في مكان آمن
• لا تشارك ملف الجلسة مع أحد

للدعم: @elweshaq
`;
        
        await bot.sendMessage(chatId, helpMsg, {
          reply_markup: {
            inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
          }
        });
        
      } else if (data === 'back_to_main') {
        await bot.answerCallbackQuery(callbackQuery.id);
        
        const existingWatcher = sessionWatchers.get(chatId);
        if (existingWatcher) {
          clearInterval(existingWatcher);
          sessionWatchers.delete(chatId);
        }
        
        await bot.sendMessage(chatId, welcomeMessage, mainKeyboard);
      }
      
    } catch (error) {
      console.error('Callback Error:', error);
      await bot.answerCallbackQuery(callbackQuery.id, { text: '❌ حدث خطأ' });
    }
  });

  bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text;
    
    if (text && text.startsWith('/')) return;
    
    const session = userSessions.get(chatId);
    
    if (session && session.method === 'pair' && session.step === 'waiting_phone') {
      const phoneNumber = text.replace(/[^0-9]/g, '');
      
      if (!phoneNumber || phoneNumber.length < 10) {
        await bot.sendMessage(chatId, '❌ رقم الهاتف غير صحيح. حاول مرة أخرى.');
        return;
      }
      
      const loadingMsg = await bot.sendMessage(chatId, '⏳ جاري إنشاء كود الربط...');
      
      try {
        const response = await axios.get(`${API_BASE_URL}/pair?number=${phoneNumber}`);
        
        if (response.data.code) {
          const pairMsg = `
┏━━━━━━━━━━━━━━━━━━━━┓
┃  𝗣𝗮𝗶𝗿 𝗖𝗼𝗱𝗲  ┃
┗━━━━━━━━━━━━━━━━━━━━┛

🔑 كود الربط الخاص بك:

\`${response.data.code}\`

📱 الخطوات:
1. افتح واتساب على هاتفك
2. اذهب إلى الإعدادات > الأجهزة المرتبطة
3. اضغط على "ربط جهاز"
4. اختر "ربط باستخدام رقم الهاتف"
5. أدخل الكود أعلاه

⏰ انتظر... سيتم إرسال الملف تلقائياً:
   • على واتساب (رسالة من نفس الرقم)
   • على تيليجرام (هنا)
`;
          
          userSessions.set(chatId, {
            method: 'pair',
            step: 'waiting_session',
            phone: phoneNumber
          });
          
          await bot.deleteMessage(chatId, loadingMsg.message_id);
          
          await bot.sendMessage(chatId, pairMsg, {
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
            }
          });

          watchSessionFile(phoneNumber, chatId);
          
        } else {
          await bot.editMessageText('❌ فشل في إنشاء كود الربط. حاول مرة أخرى.', {
            chat_id: chatId,
            message_id: loadingMsg.message_id,
            reply_markup: {
              inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
            }
          });
        }
        
      } catch (error) {
        console.error('Pair Error:', error);
        const errorMsg = error.response?.data?.code || '❌ حدث خطأ. تأكد من صحة رقم الهاتف.';
        await bot.editMessageText(errorMsg, {
          chat_id: chatId,
          message_id: loadingMsg.message_id,
          reply_markup: {
            inline_keyboard: [[{ text: '◀️ رجوع', callback_data: 'back_to_main' }]]
          }
        });
      }
    }
  });

  bot.on('polling_error', (error) => {
    console.error('Polling error:', error);
  });

  console.log('✅ Telegram Bot is running...');
  console.log('📱 API Base URL:', API_BASE_URL);
}

export default bot;
