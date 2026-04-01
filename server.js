const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors());

// Yahan hum apni API ka data store karenge
let myApiData = {
    period: "Loading...",
    bet: "Loading...",
    result: "WAITING",
    history: [] // Pichle win/loss ka record rakhne ke liye
};

// Target API URL
const SOURCE_API_URL = "https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json";

// Prediction Logic Function (Currently Random, aap apni trick laga sakte ho)
function generatePrediction() {
    const choices = ["BIG", "SMALL"];
    return choices[Math.floor(Math.random() * choices.length)];
}

// Main Engine - Har 5 second me chalta rahega
setInterval(async () => {
    try {
        // 1. Source API se data fetch karo
        const response = await axios.get(SOURCE_API_URL);
        
        // Note: Aapki Source API ka JSON structure kaisa hai us hisab se ye keys change karni pad sakti hain.
        // Maan lete hain API latest data array ke 0th index par deti hai.
        const latestData = response.data.data[0]; 
        
        const latestPeriod = latestData.issue; // Source API ka period number
        const actualResult = latestData.size;  // Source API ka result (BIG/SMALL)

        // 2. Result Check Karna (Agar latest period hamaare prediction wale period se match karta hai, matalb wo period khtm ho gaya)
        if (myApiData.period === latestPeriod && myApiData.result === "WAITING") {
            
            // Win / Loss decide karo
            if (myApiData.bet === actualResult) {
                myApiData.result = "WIN";
            } else {
                myApiData.result = "LOSS";
            }

            // Is record ko history me save kar lo (App me show karne ke kaam aayega)
            myApiData.history.unshift({
                period: myApiData.period,
                bet: myApiData.bet,
                result: myApiData.result
            });

            // History ko top 20 tak limit rakho
            if(myApiData.history.length > 20) myApiData.history.pop();
        }

        // 3. Next Period ke liye New Prediction Generate Karna
        // Jab source pe naya period aa chuka hai, tabhi hum next ka predict karenge
        if (myApiData.period !== (BigInt(latestPeriod) + 1n).toString()) {
            
            // Agla period number nikalna (e.g., 20231101 + 1)
            // BigInt use kiya taaki bade numbers me math error na aaye
            let nextPeriod = (BigInt(latestPeriod) + 1n).toString();

            // Nayi details set karo
            myApiData.period = nextPeriod;
            myApiData.bet = generatePrediction(); // Apna BIG/SMALL yaha set hoga
            myApiData.result = "WAITING"; // Kyunki abhi timer chal raha hoga
        }

    } catch (error) {
        console.log("Source API down ya Error:", error.message);
    }
}, 5000); // 5000 ms = Har 5 Second me API check karega (Instant update ke liye)

// Aapki Khud Ki API ka Endpoint
app.get('/my-prediction', (req, res) => {
    res.json(myApiData);
});

// Server Start Karo
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Bhai aapki API port ${PORT} par non-stop chal rahi hai 🚀`);
});