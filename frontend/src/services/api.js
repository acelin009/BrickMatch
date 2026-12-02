
import axios from "axios";

export const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

export const createSession = async () => {
  const response = await api.post("/session");
  return response.data;
};

export const getRecommendation = async (sessionId) => {
  const response = await api.get(
    `/recommend/${sessionId}`
  );
  return response.data;
};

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

export const getStats = async (sessionId) => {
  const response = await api.get(
    `/stats/${sessionId}`
  );
  return response.data;
};

export const getLikedSets = async (sessionId) => {
  const response = await api.get(
    `/likes/${sessionId}`
  );
  return response.data;
};

export const resetPreferences = async (sessionId) => {
  const response = await api.post("/reset", {
    session_id: sessionId,
  });

  return response.data;
};

export const getTopRecommendations = async (
  sessionId
) => {
  const response = await api.get(
    `/top/${sessionId}`
  );
  return response.data;
};

export const getAnalytics = async (sessionId) => {
  const response = await api.get(
    `/analytics/${sessionId}`
  );

  return response.data;
};


export const searchSets = async (query, filters = {}) => {

  const response = await api.get("/search", {
    params: {
      q: query,
      ...filters,
    },
  });

  return response.data;
};


export const semanticSearch = async (query) => {

  const response = await api.get("/search/semantic", {
    params: {
      q: query,
    },
    timeout: 120000,
  });

  return response.data;
};


export const getSimilarSets = async (setNum) => {

  const response = await api.get(
    `/similar/${setNum}`
  );

  return response.data;
};


export const getThemes = async () => {

  const response = await api.get("/themes");

  return response.data;
};


export const saveSet = async (sessionId, setNum) => {

  const response = await api.post(
    "/collection/save",
    {
      session_id: sessionId,
      set_num: setNum,
    }
  );

  return response.data;
};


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


export const getCollection = async (sessionId) => {

  const response = await api.get(
    `/collection/${sessionId}`
  );

  return response.data;
};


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
