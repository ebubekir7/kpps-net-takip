let myChart = null;
let myRadarChart = null;

const examForm = document.getElementById('examForm');
const totalExamsEl = document.getElementById('totalExams');
const avgNetEl = document.getElementById('avgNet');
const highestNetEl = document.getElementById('highestNet');
const historyBody = document.getElementById('historyBody');

document.addEventListener('DOMContentLoaded', loadDashboard);

examForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const date = document.getElementById('examDate').value;
    const publisher = document.getElementById('publisher').value;
    const mood = document.getElementById('examMood').value; // YENİ: Duygu durumunu çektik
    
    const trNet = Number(document.getElementById('trDogru').value) - (Number(document.getElementById('trYanlis').value) / 4);
    const matNet = Number(document.getElementById('matDogru').value) - (Number(document.getElementById('matYanlis').value) / 4);
    const tarNet = Number(document.getElementById('tarDogru').value) - (Number(document.getElementById('tarYanlis').value) / 4);
    const cogNet = Number(document.getElementById('cogDogru').value) - (Number(document.getElementById('cogYanlis').value) / 4);
    const vatNet = Number(document.getElementById('vatDogru').value) - (Number(document.getElementById('vatYanlis').value) / 4);

    const gyNet = trNet + matNet;
    const gkNet = tarNet + cogNet + vatNet;
    const totalNet = gyNet + gkNet;

    const newExam = {
        id: Date.now(),
        date: date,
        publisher: publisher,
        mood: mood, // YENİ: Objeye ekledik
        trNet: trNet, matNet: matNet, tarNet: tarNet, cogNet: cogNet, vatNet: vatNet,
        gyNet: gyNet, gkNet: gkNet, totalNet: totalNet
    };

    saveExamToLocal(newExam);
    examForm.reset();
    loadDashboard();
});

function saveExamToLocal(exam) {
    let exams = JSON.parse(localStorage.getItem('kpssExams')) || [];
    exams.push(exam);
    localStorage.setItem('kpssExams', JSON.stringify(exams));
}

function loadDashboard() {
    let exams = JSON.parse(localStorage.getItem('kpssExams')) || [];

    if (exams.length === 0) {
        totalExamsEl.textContent = "0";
        avgNetEl.textContent = "0.00";
        highestNetEl.textContent = "0.00";
        document.getElementById('smartCoachBox').style.display = 'none';
        updateChart(exams);
        updateRadarChart(exams);
        renderHistoryTable(exams);
        return;
    }

    totalExamsEl.textContent = exams.length;

    let totalScore = 0;
    let maxScore = -100;

    exams.forEach(exam => {
        totalScore += exam.totalNet;
        if (exam.totalNet > maxScore) maxScore = exam.totalNet;
    });

    const averageScore = (totalScore / exams.length).toFixed(2);
    avgNetEl.textContent = averageScore;
    highestNetEl.textContent = maxScore.toFixed(2);
    
    updateChart(exams);
    updateRadarChart(exams);
    renderHistoryTable(exams);
    analyzeMood(exams, averageScore); // YENİ: Koç algoritmasını tetikliyoruz
}

// YENİ FONKSİYON: Akıllı Koç (Psikoloji Analizi)
function analyzeMood(exams, generalAvg) {
    const coachBox = document.getElementById('smartCoachBox');
    const coachMessage = document.getElementById('coachMessage');
    
    // Analiz için en az 2 deneme verisine ihtiyacımız var
    if (exams.length < 2) {
        coachBox.style.display = 'none';
        return;
    }

    coachBox.style.display = 'block';

    // Duygu durumlarına göre netleri grupluyoruz
    const moodStats = {};
    exams.forEach(exam => {
        if(!exam.mood) return; // Eski kayıtlarda mood yoksa atla
        if(!moodStats[exam.mood]) {
            moodStats[exam.mood] = { total: 0, count: 0 };
        }
        moodStats[exam.mood].total += exam.totalNet;
        moodStats[exam.mood].count += 1;
    });

    let message = "";
    
    // Eğer 'Kaygılı' girilmiş kayıt varsa özel analiz yap
    if (moodStats['Kaygılı'] && moodStats['Kaygılı'].count > 0) {
        const kaygiAvg = moodStats['Kaygılı'].total / moodStats['Kaygılı'].count;
        const fark = (generalAvg - kaygiAvg).toFixed(1);
        
        if (kaygiAvg < generalAvg) {
            message = `Görünüşe göre <b>Kaygılı</b> hissettiğin denemelerde ortalamanın <b>${fark} net</b> altında kalıyorsun. Sınavdan önce 5 dakikalık nefes egzersizleri odaklanmana çok yardımcı olabilir! 🧘‍♂️`;
        }
    }
    
    // Eğer kaygı durumu yoksa veya düşürmüyorsa, en başarılı olduğu duygu durumunu bul
    if (message === "") {
        let bestMood = "";
        let bestAvg = -100;

        for (const [mood, data] of Object.entries(moodStats)) {
            const avg = data.total / data.count;
            if (avg > bestAvg) {
                bestAvg = avg;
                bestMood = mood;
            }
        }
        message = `En yüksek performansını <b>${bestMood}</b> hissettiğinde gösteriyorsun (Ortalama: ${bestAvg.toFixed(1)} net). Bu zihin yapısını korumaya devam et! 🚀`;
    }

    coachMessage.innerHTML = message;
}

// Çizgi Grafiği
function updateChart(exams) {
    const ctx = document.getElementById('netChart').getContext('2d');
    const chartMessage = document.getElementById('chartMessage');

    if (exams.length === 0) {
        chartMessage.style.display = 'block';
        ctx.canvas.style.display = 'none';
        return;
    } else {
        chartMessage.style.display = 'none';
        ctx.canvas.style.display = 'block';
    }

    if (myChart != null) myChart.destroy();

    myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: exams.map(e => e.date),
            datasets: [{
                label: 'Toplam Net İlerlemesi',
                data: exams.map(e => e.totalNet),
                borderColor: '#4f46e5',
                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.3
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// Radar Grafiği
function updateRadarChart(exams) {
    const ctxRadar = document.getElementById('radarChart').getContext('2d');
    if (exams.length === 0) {
        ctxRadar.canvas.style.display = 'none';
        return;
    } else {
        ctxRadar.canvas.style.display = 'block';
    }

    let avgTr = 0, avgMat = 0, avgTar = 0, avgCog = 0, avgVat = 0;
    exams.forEach(e => {
        avgTr += e.trNet || 0; avgMat += e.matNet || 0;
        avgTar += e.tarNet || 0; avgCog += e.cogNet || 0; avgVat += e.vatNet || 0;
    });

    const count = exams.length;
    const radarData = [(avgTr / count).toFixed(1), (avgMat / count).toFixed(1), (avgTar / count).toFixed(1), (avgCog / count).toFixed(1), (avgVat / count).toFixed(1)];

    if (myRadarChart != null) myRadarChart.destroy();

    myRadarChart = new Chart(ctxRadar, {
        type: 'radar',
        data: {
            labels: ['Türkçe (30)', 'Matematik (30)', 'Tarih (27)', 'Coğrafya (18)', 'Vat. (15)'],
            datasets: [{
                label: 'Ders Bazlı Ortalama Netlerin',
                data: radarData,
                backgroundColor: 'rgba(239, 68, 68, 0.2)',
                borderColor: '#ef4444',
                pointBackgroundColor: '#ef4444',
                borderWidth: 2
            }]
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { r: { beginAtZero: true, suggestedMax: 30 } } }
    });
}

// Geçmiş Tablosu
function renderHistoryTable(exams) {
    historyBody.innerHTML = '';
    if (exams.length === 0) {
        historyBody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Henüz deneme eklenmedi.</td></tr>';
        return;
    }

    [...exams].reverse().forEach(exam => {
        const tr = document.createElement('tr');
        // Yeni eklediğimiz duygu durumunu da tabloda gösteriyoruz
        const moodEmoji = exam.mood ? exam.mood.split(" ")[0] : "🤔"; 
        
        tr.innerHTML = `
            <td>${exam.date}</td>
            <td>${exam.publisher}</td>
            <td title="${exam.mood || 'Belirtilmedi'}">${moodEmoji}</td>
            <td>${exam.gyNet ? exam.gyNet.toFixed(2) : '-'}</td>
            <td>${exam.gkNet ? exam.gkNet.toFixed(2) : '-'}</td>
            <td><strong>${exam.totalNet.toFixed(2)}</strong></td>
            <td><button class="delete-btn" onclick="deleteExam(${exam.id})">Sil</button></td>
        `;
        historyBody.appendChild(tr);
    });
}

function deleteExam(id) {
    if(confirm("Silmek istediğinize emin misiniz?")) {
        let exams = JSON.parse(localStorage.getItem('kpssExams')) || [];
        exams = exams.filter(exam => exam.id !== id);
        localStorage.setItem('kpssExams', JSON.stringify(exams));
        loadDashboard();
    }
}
// HEDEF BELİRLEME VE İLERLEME ÇUBUĞU ALGORİTMASI

const setTargetBtn = document.getElementById('setTargetBtn');
const targetDisplay = document.getElementById('targetDisplay');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');

// Sayfa yüklendiğinde hedefi de getir
document.addEventListener('DOMContentLoaded', updateProgressUI);

// Butona tıklandığında hedefini sor
setTargetBtn.addEventListener('click', function() {
    let currentTarget = localStorage.getItem('kpssTarget') || 90; // Varsayılan 90 net
    let userTarget = prompt("Sınavdaki hedef netinizi girin (Örn: 95):", currentTarget);
    
    // Kullanıcı iptale basmadıysa ve boş girmediyse kaydet
    if (userTarget !== null && userTarget.trim() !== "" && !isNaN(userTarget)) {
        localStorage.setItem('kpssTarget', Number(userTarget));
        updateProgressUI(); // Arayüzü güncelle
    }
});

// İlerleme çubuğunu güncelleyen ana fonksiyon
function updateProgressUI() {
    // Hafızadaki hedefi al (Yoksa henüz belirlenmedi yazdır)
    let savedTarget = localStorage.getItem('kpssTarget');
    
    if (!savedTarget) {
        targetDisplay.textContent = "Belirlenmedi";
        progressBar.style.width = "0%";
        progressText.textContent = "Hedef belirleyerek ilerlemeni gör!";
        return;
    }

    targetDisplay.textContent = savedTarget + " Net";

    // Şu anki ortalama neti bulmamız lazım
    let exams = JSON.parse(localStorage.getItem('kpssExams')) || [];
    
    if (exams.length === 0) {
        progressBar.style.width = "0%";
        progressText.textContent = "Hedefe %0 yaklaşıldı";
        return;
    }

    let totalScore = 0;
    exams.forEach(exam => {
        totalScore += exam.totalNet;
    });

    const averageScore = totalScore / exams.length;
    
    // Matematiksel yüzde hesabı: (Mevcut Ortalama / Hedef) * 100
    let progressPercentage = (averageScore / Number(savedTarget)) * 100;
    
    // Yüzde 100'ü geçmesin (hedefi aşmış olabilir) ve sıfırın altına düşmesin
    if (progressPercentage > 100) progressPercentage = 100;
    if (progressPercentage < 0) progressPercentage = 0;

    // Arayüze yansıt
    progressBar.style.width = progressPercentage.toFixed(1) + "%";
    progressText.textContent = `Hedefe %${progressPercentage.toFixed(1)} yaklaşıldı (Ortalama: ${averageScore.toFixed(1)})`;
}

// AYRICA: loadDashboard() fonksiyonunun EN ALTINA (renderHistoryTable satırının hemen altına) şu satırı da ekle:
// updateProgressUI(); 
// Böylece yeni deneme girildiğinde veya silindiğinde bar otomatik güncellenir.