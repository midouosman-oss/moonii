const {test,expect}=require("@playwright/test");
function key(date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");}
async function seed(page){
 const now=new Date(),anchor=new Date(now),past=new Date(now);anchor.setDate(now.getDate()-11);past.setDate(now.getDate()-1);
 const lastPeriodStart=key(anchor),previous=key(past);
 await page.addInitScript(({lastPeriodStart,previous})=>{
   if(!localStorage.getItem("moonii:settings:local"))localStorage.setItem("moonii:settings:local",JSON.stringify({name:"Test",region:"",language:"en",country:"",cycleLength:28,periodLength:5,lastPeriodStart}));
   if(!localStorage.getItem("moonii:logs:local"))localStorage.setItem("moonii:logs:local",JSON.stringify({[previous]:{moods:["calm"],energy:4,sleep:"Good",notes:"Original note"}}));
 },{lastPeriodStart,previous});
 return previous;
}
test("cycle navigation, settings and return to current cycle",async({page})=>{
 await seed(page);await page.setViewportSize({width:390,height:844});await page.goto("http://localhost:8081/cycle");
 await expect(page.getByTestId("cycle-wheel")).toBeVisible({timeout:30000});
 const range=await page.getByTestId("cycle-current").textContent();
 await page.getByTestId("cycle-next").click();
 await expect(page.getByTestId("cycle-current")).not.toHaveText(range);
 await page.getByTestId("cycle-current").click();
 await expect(page.getByTestId("cycle-current")).toHaveText(range);
 await page.getByTestId("cycle-day-5").click();
 await expect(page.getByTestId("cycle-wheel")).toContainText("Menstrual");
 await page.goto("http://localhost:8081/profile");
 await page.getByTestId("edit-cycle-settings").click();
 await page.getByTestId("profile-cycle-length").fill("30");
 await page.getByTestId("profile-save-settings").click();
 await expect(page.getByTestId("profile-cycle-length")).toHaveCount(0);
 await page.reload();
 await page.getByTestId("edit-cycle-settings").click();
 await expect(page.getByTestId("profile-cycle-length")).toHaveValue("30");
});
test("edit a historical daily log without writing today's log",async({page})=>{
 const previous=await seed(page);await page.goto("http://localhost:8081/log");
 await page.getByTestId("edit-log-"+previous).click({timeout:30000});
 await expect(page.getByTestId("daily-log-note")).toHaveValue("Original note");
 await page.getByTestId("daily-log-note").fill("Edited historical note");
 await page.getByTestId("daily-log-save").click();
 await expect(page.getByText("Edited historical note",{exact:false})).toBeVisible();
 await page.reload();
 await expect(page.getByText("Edited historical note",{exact:false})).toBeVisible();
 const logs=await page.evaluate(()=>JSON.parse(localStorage.getItem("moonii:logs:local")));
 expect(Object.keys(logs)).toEqual([previous]);expect(logs[previous].notes).toBe("Edited historical note");
});
test("report renders energy and sleep counts from entries",async({page})=>{
 await seed(page);await page.goto("http://localhost:8081/report");
 await expect(page.getByTestId("report-energy")).toBeVisible({timeout:30000});
 // On the first of the month the historical seed belongs to last month.
 if(new Date().getDate()===1)await page.getByRole("button",{name:"Previous month"}).click();
 await expect(page.getByTestId("report-energy")).toContainText("High");
 await expect(page.getByTestId("report-sleep")).toContainText("Good");
});

test("privacy, daily reminder and past log deletion",async({page})=>{
 const previous=await seed(page);
 await page.setViewportSize({width:390,height:844});
 await page.goto("http://localhost:8081/profile");
 await expect(page.getByTestId("profile-privacy")).toBeVisible({timeout:30000});
 await page.getByRole("switch").click();
 await page.goto("http://localhost:8081/");
 await page.getByTestId("home-reminders").click();
 await expect(page.getByTestId("reminder-check-in")).toBeVisible();
 await page.getByTestId("reminder-check-in").click();
 await expect(page.getByTestId("daily-log-note")).toBeVisible();
 await page.goto("http://localhost:8081/log");
 await page.getByText("Delete",{exact:true}).first().click();
 await page.getByTestId("confirm-delete-"+previous).click();
 await expect(page.getByTestId("edit-log-"+previous)).toHaveCount(0);
});
test("existing completed account does not reopen questionnaire",async({page})=>{
 await seed(page);await page.goto("http://localhost:8081/onboarding");
 await expect(page.getByTestId("home-wheel")).toBeVisible({timeout:30000});
 await expect(page.getByPlaceholder("DD/MM/YYYY")).toHaveCount(0);
});
