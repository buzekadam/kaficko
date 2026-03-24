const API_BASE = "https://crm.skch.cz/ajax0/procedure.php";

const userSelect = document.getElementById("userSelect");
const drinksContainer = document.getElementById("drinksContainer");
const saveBtn = document.getElementById("saveBtn");
const statusMsg = document.getElementById("statusMsg");

let drinkCounts = {}; 

function setCookie(name, value, days) {
    let expires = "";
    if (days) {
        let date = new Date();
        date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
        expires = "; expires=" + date.toUTCString();
    }
    document.cookie = name + "=" + (value || "")  + expires + "; path=/";
}

function getCookie(name) {
    let nameEQ = name + "=";
    let ca = document.cookie.split(';');
    for(let i = 0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) == ' ') c = c.substring(1, c.length);
        if (c.indexOf(nameEQ) == 0) return c.substring(nameEQ.length, c.length);
    }
    return null;
}

async function loadUsers() {
    try {
        let res = await fetch(API_BASE + "?cmd=getPeopleList");
        let data = await res.json();
        
        userSelect.innerHTML = "<option value=''>-- Vyber uživatele --</option>";
        
        for (let key in data) {
            let option = document.createElement("option");
            if (typeof data[key] === 'object') {
                option.value = data[key].id || key;
                option.textContent = data[key].name || data[key].jmeno || "Uživatel " + key;
            } else {
                option.value = key;
                option.textContent = data[key];
            }
            userSelect.appendChild(option);
        }

        let savedUser = localStorage.getItem("lastUser") || getCookie("lastUser");
        if (savedUser) {
            userSelect.value = savedUser;
        }
    } catch (err) {
        userSelect.innerHTML = "<option>Chyba načítání</option>";
    }
}

async function loadDrinks() {
    try {
        let res = await fetch(API_BASE + "?cmd=getTypesList");
        let data = await res.json();
        
        drinksContainer.innerHTML = "";
        
        for (let key in data) {
            let drinkName = data[key].typ;
            drinkCounts[drinkName] = 0; 

            let div = document.createElement("div");
            div.className = "drink-item";

            let spanName = document.createElement("span");
            spanName.className = "drink-name";
            spanName.textContent = drinkName;

            let controlsDiv = document.createElement("div");
            controlsDiv.className = "controls";

            let btnMinus = document.createElement("button");
            btnMinus.className = "btn";
            btnMinus.textContent = "-";
            
            let spanCount = document.createElement("span");
            spanCount.className = "count";
            spanCount.textContent = "0";

            let btnPlus = document.createElement("button");
            btnPlus.className = "btn";
            btnPlus.textContent = "+";

            btnPlus.addEventListener("click", function() {
                drinkCounts[drinkName]++;
                spanCount.textContent = drinkCounts[drinkName];
            });

            btnMinus.addEventListener("click", function() {
                if (drinkCounts[drinkName] > 0) {
                    drinkCounts[drinkName]--;
                    spanCount.textContent = drinkCounts[drinkName];
                }
            });

            controlsDiv.appendChild(btnMinus);
            controlsDiv.appendChild(spanCount);
            controlsDiv.appendChild(btnPlus);

            div.appendChild(spanName);
            div.appendChild(controlsDiv);

            drinksContainer.appendChild(div);
        }
    } catch (err) {
        drinksContainer.innerHTML = "<p>Chyba při načítání nápojů.</p>";
    }
}

userSelect.addEventListener("change", function() {
    let userVal = userSelect.value;
    localStorage.setItem("lastUser", userVal);  
    setCookie("lastUser", userVal, 30);         
});

saveBtn.addEventListener("click", async function() {
    let userVal = userSelect.value;
    
    if (!userVal) {
        alert("Musíš vybrat uživatele!");
        return;
    }

    let payloadDrinks = [];
    for (let d in drinkCounts) {
        payloadDrinks.push({
            "type": d,
            "value": drinkCounts[d]
        });
    }

    let payload = {
        "user": userVal,
        "drinks": payloadDrinks
    };

    saveBtn.disabled = true;
    statusMsg.textContent = "Odesílám data...";
    statusMsg.style.color = "black";

    try {
        let res = await fetch(API_BASE + "?cmd=saveDrinks", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });
        
        if (res.ok) {
            statusMsg.textContent = "Úspěšně uloženo!";
            statusMsg.style.color = "green";
            
            for (let d in drinkCounts) {
                drinkCounts[d] = 0;
            }
            let countsUI = document.querySelectorAll(".count");
            countsUI.forEach(el => el.textContent = "0");

            setTimeout(() => { statusMsg.textContent = ""; }, 3000);
        } else {
            statusMsg.textContent = "Chyba na serveru při ukládání.";
            statusMsg.style.color = "red";
        }
    } catch (err) {
        statusMsg.textContent = "Chyba připojení.";
        statusMsg.style.color = "red";
    }
    
    saveBtn.disabled = false;
});

loadUsers();
loadDrinks();