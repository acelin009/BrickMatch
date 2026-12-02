
import axios from "axios";


export const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";


const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});


// Create a persistent user session

export const createSession = async () => {

  const response = await api.post("/session");

  return response.data;

};


// Get next recommendation

export const getRecommendation = async (sessionId) => {

  const response = await api.get(
    `/recommend/${sessionId}`
  );

  return response.data;

};


// Submit user feedback

export const sendFeedback = async (
  sessionId,
  setNum,
  liked
) => {

  const response = await api.post("/feedback", {
    session_id: sessionId,
    set_num: setNum,
    liked: liked,
  });

  return response.data;

};


// Get user statistics

export const getStats = async (sessionId) => {

  const response = await api.get(
    `/stats/${sessionId}`
  );

  return response.data;

};


// Get liked LEGO sets

export const getLikedSets = async (sessionId) => {

  const response = await api.get(
    `/likes/${sessionId}`
  );

  return response.data;

};


// Reset learned preferences

export const resetPreferences = async (sessionId) => {

  const response = await api.post("/reset", {
    session_id: sessionId,
  });

  return response.data;

};


// Get personalized recommendations

export const getTopRecommendations = async (
  sessionId
) => {

  const response = await api.get(
    `/top/${sessionId}`
  );

  return response.data;

};


// Get analytics dashboard data

export const getAnalytics = async (sessionId) => {

  const response = await api.get(
    `/analytics/${sessionId}`
  );

  return response.data;

};


// Catalogue keyword search

export const searchSets = async (
  query,
  filters = {}
) => {

  const response = await api.get("/search", {

    params: {
      q: query,
      ...filters,
    },

  });

  return response.data;

};


// CLIP semantic text search

export const semanticSearch = async (query) => {

  const response = await api.get(
    "/search/semantic",
    {
      params: {
        q: query,
      },
      timeout: 120000,
    }
  );

  return response.data;

};


// Visually similar LEGO sets

export const getSimilarSets = async (setNum) => {

  const response = await api.get(
    `/similar/${setNum}`
  );

  return response.data;

};


// Get catalogue themes

export const getThemes = async () => {

  const response = await api.get("/themes");

  return response.data;

};


// Save a LEGO set

export const saveSet = async (
  sessionId,
  setNum
) => {

  const response = await api.post(
    "/collection/save",
    {
      session_id: sessionId,
      set_num: setNum,
    }
  );

  return response.data;

};


// Remove a saved LEGO set

export const removeSavedSet = async (
  sessionId,
  setNum
) => {

  const response = await api.post(
    "/collection/remove",
    {
      session_id: sessionId,
      set_num: setNum,
    }
  );

  return response.data;

};


// Get complete user collection

export const getCollection = async (sessionId) => {

  const response = await api.get(
    `/collection/${sessionId}`
  );

  return response.data;

};


// CLIP image upload search

export const searchByImage = async (file) => {

  const formData = new FormData();

  formData.append("file", file);

  const response = await api.post(
    "/search/image",
    formData,
    {
      timeout: 120000,
    }
  );

  return response.data;

};


// Resolve local and external image URLs

export function resolveImage(url) {

  if (!url || typeof url !== "string") {
    return null;
  }

  try {

    return new URL(
      url,
      API_URL.replace(/\/$/, "") + "/"
    ).href;

  } catch {

    return null;

  }

}
