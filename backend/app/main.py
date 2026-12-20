from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.assignment import router as assignment_router
from app.api.branch_and_bound import router as bb_router
from app.api.cpm import router as cpm_router
from app.api.game_theory import router as game_theory_router
from app.api.graphical import router as graphical_router
from app.api.simplex import router as simplex_router
from app.api.transport import router as transport_router

app = FastAPI(
    title="oi2io API",
    version="0.1.0",
    description="Operations Research step-by-step solver API (FOI Varaždin)",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(simplex_router)
app.include_router(graphical_router)
app.include_router(transport_router)
app.include_router(cpm_router)
app.include_router(assignment_router)
app.include_router(bb_router)
app.include_router(game_theory_router)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "oi2io-backend"}
