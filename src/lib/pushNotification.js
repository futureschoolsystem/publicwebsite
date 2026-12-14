// src/lib/pushNotification.js
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import path from "path";
import fs from "fs";

function getFirebaseMessaging() {
  if (getApps().length > 0) {
    return getMessaging();
  }

  try {
    let credentialData = null;

    // 1. Check for service-account.json in the project root
    const keyPath = path.join(process.cwd(), "service-account.json");
    const altKeyPath = path.join(process.cwd(), "firebase-service-account.json");

    if (fs.existsSync(keyPath)) {
      credentialData = JSON.parse(fs.readFileSync(keyPath, "utf-8"));
    } else if (fs.existsSync(altKeyPath)) {
      credentialData = JSON.parse(fs.readFileSync(altKeyPath, "utf-8"));
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      try {
        let rawEnv = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
        // Strip accidental outer single or double quotes when copied from .env files
        if (
          (rawEnv.startsWith("'") && rawEnv.endsWith("'")) ||
          (rawEnv.startsWith('"') && rawEnv.endsWith('"'))
        ) {
          rawEnv = rawEnv.slice(1, -1).trim();
        }
        credentialData = JSON.parse(rawEnv);
      } catch (parseErr) {
        console.error("Error parsing FIREBASE_SERVICE_ACCOUNT env var:", parseErr);
      }
    } else if (process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
      credentialData = {
        projectId: process.env.FIREBASE_PROJECT_ID || "futureschoolsystem",
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      };
    }

    if (credentialData) {
      if (typeof credentialData.private_key === "string") {
        credentialData.private_key = credentialData.private_key.replace(/\\n/g, "\n");
      }
      initializeApp({
        credential: cert(credentialData),
        projectId: credentialData.project_id || credentialData.projectId || "futureschoolsystem",
      });
      console.log("Firebase Admin successfully initialized for Push Notifications.");
      return getMessaging();
    } else {
      console.warn("⚠️ Firebase service-account.json not found in website root. Push notifications won't send until key is added.");
      return null;
    }
  } catch (err) {
    console.error("Error initializing Firebase Admin:", err);
    return null;
  }
}

function buildTopicMessage({ title, body, topic, data = {} }) {
  const stringData = {};
  for (const [key, value] of Object.entries(data)) {
    stringData[key] = String(value);
  }
  stringData["title"] = String(title);
  stringData["body"] = String(body);
  stringData["click_action"] = "FLUTTER_NOTIFICATION_CLICK";

  return {
    topic,
    notification: {
      title,
      body,
    },
    data: stringData,
    android: {
      priority: "high",
      notification: {
        channelId: "fss_alerts_channel",
        sound: "default",
        priority: "max",
        defaultSound: true,
        defaultVibrateTimings: true,
        visibility: "public",
        tag: String(data.id || `fss_${Date.now()}`),
      },
    },
  };
}

/**
 * Sends a real-time high-priority push notification to all parents via Firebase Cloud Messaging.
 * Works even when the mobile app is completely closed or in deep sleep.
 */
export async function sendPushNotification({
  title,
  body,
  topic = "notices",
  data = {},
}) {
  const messaging = getFirebaseMessaging();
  if (!messaging) {
    console.warn("Skipping push notification: Firebase Messaging not initialized.");
    return false;
  }

  try {
    const message = buildTopicMessage({ title, body, topic, data });
    const response = await messaging.send(message);
    console.log("Push notification successfully sent via Firebase:", response);
    return true;
  } catch (error) {
    console.error("Failed to send push notification via Firebase:", error);
    return false;
  }
}

/**
 * Sends a push notification to multiple FCM topics in batches of 500 via sendEach.
 */
export async function sendPushToTopics({
  topics = [],
  title,
  body,
  data = {},
}) {
  const uniqueTopics = [...new Set(topics.filter(Boolean))];
  if (uniqueTopics.length === 0) {
    return { sent: false, successCount: 0, failureCount: 0 };
  }

  const messaging = getFirebaseMessaging();
  if (!messaging) {
    console.warn("Skipping batch push notification: Firebase Messaging not initialized.");
    return { sent: false, successCount: 0, failureCount: uniqueTopics.length };
  }

  try {
    let successCount = 0;
    let failureCount = 0;
    const chunkSize = 500;

    for (let i = 0; i < uniqueTopics.length; i += chunkSize) {
      const chunk = uniqueTopics.slice(i, i + chunkSize);
      const messages = chunk.map((topic) =>
        buildTopicMessage({ title, body, topic, data })
      );
      const res = await messaging.sendEach(messages);
      successCount += res.successCount;
      failureCount += res.failureCount;
    }

    console.log(
      `Batch push finished (${uniqueTopics.length} topics): ${successCount} sent, ${failureCount} failed.`
    );
    return { sent: successCount > 0, successCount, failureCount };
  } catch (error) {
    console.error("Failed to send batch push notification via Firebase:", error);
    return { sent: false, successCount: 0, failureCount: uniqueTopics.length };
  }
}
