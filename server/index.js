require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const twilio = require('twilio');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Twilio only if credentials exist
const client = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_ACCOUNT_SID !== 'your_account_sid_here'
  ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
  : null;

let campaigns = {};
let logs = [];
let scheduledJobs = {};

async function placeCall(contact, campaignId) {
  const campaign = campaigns[campaignId];
  if (!campaign) return;

  const logEntry = {
    id: uuidv4(),
    campaignId,
    campaignName: campaign.name,
    contactName: contact.name,
    phone: contact.phone,
    timestamp: new Date().toISOString(),
    status: 'initiated',
  };

  try {
    if (!client) {
      logEntry.status = 'called';
      logEntry.callId = 'SIMULATED-' + Date.now();
      console.log(`📞 [SIMULATED] Called ${contact.name} (${contact.phone})`);
    } else {
      const call = await client.calls.create({
        to: contact.phone,
        from: process.env.TWILIO_PHONE_NUMBER,
        twiml: `<Response><Say voice="alice">Hello ${contact.name}, this is an automated call from ${campaign.name}. Please respond at your earliest convenience. Thank you.</Say></Response>`,
      });
      logEntry.status = 'called';
      logEntry.callId = call.sid;
      console.log(`✅ Called ${contact.name} (${contact.phone}) — SID: ${call.sid}`);
    }
  } catch (err) {
    logEntry.status = 'failed';
    logEntry.error = err.message;
    console.error(`❌ Failed to call ${contact.name}: ${err.message}`);
  }

  logs.unshift(logEntry);
}

function isCampaignActive(campaign) {
  return campaign.active && new Date() < new Date(campaign.deadline);
}

function minutesToCron(minutes) {
  if (minutes < 60) return `*/${minutes} * * * *`;
  return `0 */${Math.floor(minutes / 60)} * * *`;
}

function startCampaignScheduler(campaignId) {
  const campaign = campaigns[campaignId];
  if (!campaign) return;

  if (scheduledJobs[campaignId]) {
    scheduledJobs[campaignId].stop();
    delete scheduledJobs[campaignId];
  }

  console.log(`🕒 Scheduling "${campaign.name}" every ${campaign.intervalMinutes} min`);
  campaign.contacts.forEach(contact => placeCall(contact, campaignId));

  const job = cron.schedule(minutesToCron(campaign.intervalMinutes), () => {
    const current = campaigns[campaignId];
    if (!current || !isCampaignActive(current)) {
      job.stop();
      delete scheduledJobs[campaignId];
      if (current) campaigns[campaignId] = { ...current, active: false };
      return;
    }
    current.contacts.forEach(contact => placeCall(contact, campaignId));
  });

  scheduledJobs[campaignId] = job;
}

app.get('/api/campaigns', (req, res) => {
  res.json(Object.values(campaigns).map(c => ({ ...c, isExpired: new Date() >= new Date(c.deadline) })));
});

app.get('/api/campaigns/:id', (req, res) => {
  const campaign = campaigns[req.params.id];
  if (!campaign) return res.status(404).json({ error: 'Not found' });
  res.json(campaign);
});

app.post('/api/campaigns', (req, res) => {
  const { name, contacts, intervalMinutes, deadline } = req.body;
  if (!name || !contacts?.length || !intervalMinutes || !deadline) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const id = uuidv4();
  const campaign = { id, name, contacts, intervalMinutes: Number(intervalMinutes), deadline, active: true, createdAt: new Date().toISOString() };
  campaigns[id] = campaign;
  startCampaignScheduler(id);
  res.status(201).json(campaign);
});

app.patch('/api/campaigns/:id/stop', (req, res) => {
  if (!campaigns[req.params.id]) return res.status(404).json({ error: 'Not found' });
  campaigns[req.params.id].active = false;
  if (scheduledJobs[req.params.id]) { scheduledJobs[req.params.id].stop(); delete scheduledJobs[req.params.id]; }
  res.json({ message: 'Stopped', campaign: campaigns[req.params.id] });
});

app.patch('/api/campaigns/:id/restart', (req, res) => {
  const campaign = campaigns[req.params.id];
  if (!campaign) return res.status(404).json({ error: 'Not found' });
  if (new Date() >= new Date(campaign.deadline)) return res.status(400).json({ error: 'Deadline passed' });
  campaigns[req.params.id].active = true;
  startCampaignScheduler(req.params.id);
  res.json({ message: 'Restarted', campaign: campaigns[req.params.id] });
});

app.delete('/api/campaigns/:id', (req, res) => {
  if (!campaigns[req.params.id]) return res.status(404).json({ error: 'Not found' });
  if (scheduledJobs[req.params.id]) { scheduledJobs[req.params.id].stop(); delete scheduledJobs[req.params.id]; }
  delete campaigns[req.params.id];
  res.json({ message: 'Deleted' });
});

app.get('/api/logs', (req, res) => {
  const { campaignId } = req.query;
  res.json(campaignId ? logs.filter(l => l.campaignId === campaignId) : logs);
});

app.delete('/api/logs', (req, res) => { logs = []; res.json({ message: 'Cleared' }); });

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', activeCampaigns: Object.keys(scheduledJobs).length, mode: client ? 'LIVE' : 'SIMULATION' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 AutoCaller running on http://localhost:${PORT} [${client ? 'LIVE' : 'SIMULATION'} mode]`);
});



// require("dotenv").config();
// const express = require("express");
// const cors = require("cors");
// const cron = require("node-cron");
// const { v4: uuidv4 } = require("uuid");

// const app = express();
// app.use(cors());
// app.use(express.json());

// let campaigns = {};
// let logs = [];
// let scheduledJobs = {};

// async function placeCall(contact, campaignId) {
//   const campaign = campaigns[campaignId];
//   if (!campaign) return;

//   const logEntry = {
//     id: uuidv4(),
//     campaignId,
//     campaignName: campaign.name,
//     contactName: contact.name,
//     phone: contact.phone,
//     timestamp: new Date().toISOString(),
//     status: "initiated",
//   };

//   try {
//     if (
//       !process.env.INFOBIP_API_KEY ||
//       process.env.INFOBIP_API_KEY === "your_api_key_here"
//     ) {
//       logEntry.status = "called";
//       logEntry.callId = "SIMULATED-" + Date.now();
//       console.log(`📞 [SIMULATED] Called ${contact.name} (${contact.phone})`);
//     } else {
//       const response = await fetch(
//         `https://${process.env.INFOBIP_BASE_URL}/tts/3/single`,
//         {
//           method: "POST",
//           headers: {
//             Authorization: `App ${process.env.INFOBIP_API_KEY}`,
//             "Content-Type": "application/json",
//             Accept: "application/json",
//           },
//           body: JSON.stringify({
//             messages: [
//               {
//                 from: "InfoSMS",
//                 destinations: [{ to: contact.phone }],
//                 text: `Hello ${contact.name}. This is an automated call from ${campaign.name}. Please respond at your earliest convenience. Thank you.`,
//                 language: { languageCode: "en" },
//                 voice: { name: "Joanna", gender: "female" },
//               },
//             ],
//           }),
//         },
//       );

//       const data = await response.json();
//       console.log("Infobip response:", JSON.stringify(data));

//       if (data.messages && data.messages[0]) {
//         const msg = data.messages[0];
//         if (
//           msg.status.groupName === "PENDING" ||
//           msg.status.groupName === "ACCEPTED"
//         ) {
//           logEntry.status = "called";
//           logEntry.callId = msg.messageId;
//           console.log(
//             `✅ Called ${contact.name} (${contact.phone}) — ID: ${msg.messageId}`,
//           );
//         } else {
//           throw new Error(`${msg.status.name}: ${msg.status.description}`);
//         }
//       } else {
//         throw new Error(
//           data.requestError?.serviceException?.text || JSON.stringify(data),
//         );
//       }
//     }
//   } catch (err) {
//     logEntry.status = "failed";
//     logEntry.error = err.message;
//     console.error(`❌ Failed to call ${contact.name}: ${err.message}`);
//   }

//   logs.unshift(logEntry);
// }

// function isCampaignActive(campaign) {
//   return campaign.active && new Date() < new Date(campaign.deadline);
// }

// function minutesToCron(minutes) {
//   if (minutes < 60) return `*/${minutes} * * * *`;
//   return `0 */${Math.floor(minutes / 60)} * * *`;
// }

// function startCampaignScheduler(campaignId) {
//   const campaign = campaigns[campaignId];
//   if (!campaign) return;

//   if (scheduledJobs[campaignId]) {
//     scheduledJobs[campaignId].stop();
//     delete scheduledJobs[campaignId];
//   }

//   console.log(
//     `🕒 Scheduling "${campaign.name}" every ${campaign.intervalMinutes} min`,
//   );
//   campaign.contacts.forEach((contact) => placeCall(contact, campaignId));

//   const job = cron.schedule(minutesToCron(campaign.intervalMinutes), () => {
//     const current = campaigns[campaignId];
//     if (!current || !isCampaignActive(current)) {
//       job.stop();
//       delete scheduledJobs[campaignId];
//       if (current) campaigns[campaignId] = { ...current, active: false };
//       return;
//     }
//     current.contacts.forEach((contact) => placeCall(contact, campaignId));
//   });

//   scheduledJobs[campaignId] = job;
// }

// app.get("/api/campaigns", (req, res) => {
//   res.json(
//     Object.values(campaigns).map((c) => ({
//       ...c,
//       isExpired: new Date() >= new Date(c.deadline),
//     })),
//   );
// });

// app.get("/api/campaigns/:id", (req, res) => {
//   const campaign = campaigns[req.params.id];
//   if (!campaign) return res.status(404).json({ error: "Not found" });
//   res.json(campaign);
// });

// app.post("/api/campaigns", (req, res) => {
//   const { name, contacts, intervalMinutes, deadline } = req.body;
//   if (!name || !contacts?.length || !intervalMinutes || !deadline) {
//     return res.status(400).json({ error: "Missing required fields" });
//   }
//   const id = uuidv4();
//   const campaign = {
//     id,
//     name,
//     contacts,
//     intervalMinutes: Number(intervalMinutes),
//     deadline,
//     active: true,
//     createdAt: new Date().toISOString(),
//   };
//   campaigns[id] = campaign;
//   startCampaignScheduler(id);
//   res.status(201).json(campaign);
// });

// app.patch("/api/campaigns/:id/stop", (req, res) => {
//   if (!campaigns[req.params.id])
//     return res.status(404).json({ error: "Not found" });
//   campaigns[req.params.id].active = false;
//   if (scheduledJobs[req.params.id]) {
//     scheduledJobs[req.params.id].stop();
//     delete scheduledJobs[req.params.id];
//   }
//   res.json({ message: "Stopped", campaign: campaigns[req.params.id] });
// });

// app.patch("/api/campaigns/:id/restart", (req, res) => {
//   const campaign = campaigns[req.params.id];
//   if (!campaign) return res.status(404).json({ error: "Not found" });
//   if (new Date() >= new Date(campaign.deadline))
//     return res.status(400).json({ error: "Deadline passed" });
//   campaigns[req.params.id].active = true;
//   startCampaignScheduler(req.params.id);
//   res.json({ message: "Restarted", campaign: campaigns[req.params.id] });
// });

// app.delete("/api/campaigns/:id", (req, res) => {
//   if (!campaigns[req.params.id])
//     return res.status(404).json({ error: "Not found" });
//   if (scheduledJobs[req.params.id]) {
//     scheduledJobs[req.params.id].stop();
//     delete scheduledJobs[req.params.id];
//   }
//   delete campaigns[req.params.id];
//   res.json({ message: "Deleted" });
// });

// app.get("/api/logs", (req, res) => {
//   const { campaignId } = req.query;
//   res.json(campaignId ? logs.filter((l) => l.campaignId === campaignId) : logs);
// });

// app.delete("/api/logs", (req, res) => {
//   logs = [];
//   res.json({ message: "Cleared" });
// });

// app.get("/api/health", (req, res) => {
//   res.json({
//     status: "ok",
//     activeCampaigns: Object.keys(scheduledJobs).length,
//     mode:
//       process.env.INFOBIP_API_KEY &&
//       process.env.INFOBIP_API_KEY !== "your_api_key_here"
//         ? "LIVE"
//         : "SIMULATION",
//   });
// });

// const PORT = process.env.PORT || 4000;
// app.listen(PORT, () => {
//   const mode =
//     process.env.INFOBIP_API_KEY &&
//     process.env.INFOBIP_API_KEY !== "your_api_key_here"
//       ? "LIVE"
//       : "SIMULATION";
//   console.log(
//     `🚀 AutoCaller running on http://localhost:${PORT} [${mode} mode]`,
//   );
// });
