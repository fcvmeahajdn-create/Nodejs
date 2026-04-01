const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(cors());

let myApiData = {
    period: "Loading...",
    bet: "Loading...",
    result: "WAITING",
    history: []
};

const SOURCE_API_URL = "https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json";

function generatePrediction() {
    const choices = ["BIG", "SMALL"];
    return choices[Math.floor(Math.random() * choices.length)];
}

// Ye engine har 5 second me unki API check karega
setInterval(async () => {
    try {
        const response = await axios.get(SOURCE_API_URL);
        
        // UNKI API KA NAYA STRUCTURE
        const latestData = response.data.data.list[0]; 
        const latestPeriod = latestData.issueNumber; // 20260401100011036
        const winNumber = parseInt(latestData.number); // 0-9 number

        // Number ko BIG ya SMALL me convert karna
        let actualResult = "";
        if (winNumber >= 0 && winNumber <= 4) {
            actualResult = "SMALL";
        } else {
            actualResult = "BIG";
        }

        // RESULT CHECK KARNA
        if (myApiData.period === latestPeriod && myApiData.result === "WAITING") {
            
            if (myApiData.bet === actualResult) {
                myApiData.result = "WIN";
            } else {
                myApiData.result = "LOSS";
            }

            myApiData.history.unshift({
                period: myApiData.period,
                bet: myApiData.bet,
                result: myApiData.result,
                actual_number: winNumber // History me actual number bhi dikhayega
            });

            if(myApiData.history.length > 20) myApiData.history.pop();
        }

        // NAYA PREDICTION GENERATE KARNA
        if (myApiData.period !== (BigInt(latestPeriod) + 1n).toString()) {
            let nextPeriod = (BigInt(latestPeriod) + 1n).toString();

            myApiData.period = nextPeriod;
            myApiData.bet = generatePrediction(); 
            myApiData.result = "WAITING"; 
        }

    } catch (error) {
        console.log("Source API down ya Error:", error.message);
    }
}, 5000); 

app.get('/my-prediction', (req, res) => {
    res.json(myApiData);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
