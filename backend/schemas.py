
from pydantic import BaseModel


class FeedbackRequest(BaseModel):
    session_id: str
    set_num: str
    liked: bool


class SessionRequest(BaseModel):
    session_id: str


class SessionResponse(BaseModel):
    session_id: str
    message: str

class SaveSetRequest(BaseModel):

    session_id: str
    set_num: str