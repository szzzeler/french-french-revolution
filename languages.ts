import phrases from './translations.json'
export type Locale='en'|keyof typeof phrases
export let lang:Locale='en'
export function select(value:string){
 lang=value==='pt-BR'||value==='zh-HK'||value==='fa'?value:'en'
}
export function translate(i:number,en:string){return lang==='en'?en:phrases[lang][i]}
const dictionary:Record<string,string[]>={}
for(const row of `
Play|開始|Jogar|بازی
Reduce motion|減少動態效果|Reduzir movimento|کاهش حرکت
RHYTHM  /  LANGUAGE|節奏  /  語言|RITMO  /  IDIOMA|ریتم  /  زبان
Choose a level|選擇難度|Escolha o nível|انتخاب سطح
Beginner|初級|Iniciante|مبتدی
Intermediate|中級|Intermediário|متوسط
Start with the basics|由基礎開始|Comece pelo básico|از پایه شروع کنید
More complex grammar|進階文法|Gramática mais complexa|دستور زبان پیشرفته‌تر
To be · Present tense|係 · 現在式|Ser / estar · Presente|بودن · زمان حال
Listen & Remember|聆聽與記憶|Ouça e memorize|گوش کنید و به خاطر بسپارید
Tap each word on cue · 60 sec|每個詞按一下 · 60 秒|Toque a cada palavra · 60 s|برای هر واژه یک ضربه · ۶۰ ثانیه
Recognise|聽聲配對|Reconheça|تشخیص
Hear the French and match its meaning|聽法文，選出意思|Ouça em francês e escolha o significado|فرانسوی را بشنوید و معنی را انتخاب کنید
Recall|填空|Relembre|یادآوری
Fill in the missing verb|填上欠缺的動詞|Complete com o verbo|فعل جاافتاده را بنویسید
Survive|生存挑戰|Sobreviva|بقا
Complete sentences against the clock|限時完成句子|Complete frases contra o relógio|جمله‌ها را در زمان محدود کامل کنید
Coming soon|即將推出|Em breve|به‌زودی
MENU|選單|MENU|منو
LEVELS|難度|NÍVEIS|سطح‌ها
LESSONS|課程|LIÇÕES|درس‌ها
STAGES|關卡|FASES|مرحله‌ها
← Stages|← 關卡|← Fases|مرحله‌ها →
← Back|← 返回|← Voltar|بازگشت →
Not played|未玩過|Não jogado|بازی نشده
Best|最高|Melhor|بهترین
Last|上次|Última|آخرین
Avg. best|平均最高分|Média dos recordes|میانگین بهترین‌ها
stages played|關已玩|fases jogadas|مرحله بازی شده
Storage unavailable. New scores last for this session only.|未能儲存，分數只在本次遊戲有效。|Sem armazenamento. Pontuações só nesta sessão.|امتیازها فقط در این نشست می‌مانند.
To be|係|Ser / estar|بودن
Listen and repeat. Tap the matching arrow once per spoken word.|聽完跟住讀，每個詞按一次相應箭嘴。|Ouça e repita. Aperte a seta indicada a cada palavra.|گوش کنید و تکرار کنید. برای هر واژه یک بار پیکان درست را بزنید.
Start track|開始|Iniciar faixa|شروع
Pause|暫停|Pausar|مکث
Resume|繼續|Continuar|ادامه
Restart|重新開始|Reiniciar|شروع دوباره
Loading…|載入中…|Carregando…|در حال بارگذاری…
Listen & repeat|聽完跟住讀|Ouça e repita|گوش کنید و تکرار کنید
Quick review|快速溫習|Revisão rápida|مرور سریع
One last beat…|最後一拍…|Última batida…|آخرین ضرب…
Back to menu|返回選單|Voltar ao menu|بازگشت به منو
Rhythm score|節奏得分|Pontuação de ritmo|امتیاز ریتم
words hit|個詞命中|palavras acertadas|واژه درست
Best combo|最高連擊|Melhor sequência|بهترین زنجیره
COMBO|連擊|COMBO|پیاپی
Tap on yellow|轉黃時按|Toque no amarelo|هنگام زرد شدن بزنید
Match the arrow|按相應箭嘴|Siga a seta|پیکان را بزنید
Retry|重試|Tentar novamente|تلاش دوباره
Audio unavailable. Check the audio files and try again.|未能播放音訊，請重試。|Áudio indisponível. Tente novamente.|صدا در دسترس نیست. دوباره تلاش کنید.
VOL|音量|VOL|صدا
Track progress|播放進度|Progresso|پیشرفت
Left|左|Esquerda|چپ
Down|下|Baixo|پایین
Up|上|Cima|بالا
Right|右|Direita|راست
`.trim().split('\n')){
 const [id,...values]=row.split('|');dictionary[id]=values
}
export function tr(text:string){
 return dictionary[text]?.[['zh-HK','pt-BR','fa'].indexOf(lang)]??text
}
