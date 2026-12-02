
import asyncio
import logging

from contextlib import asynccontextmanager, suppress

from backend.session_manager import session_manager


logger = logging.getLogger(__name__)


def is_session_route(path):

    exact_paths = {

        "/session",

        "/feedback",

        "/reset",

        "/collection/save",

        "/collection/remove"

    }

    prefixes = (

        "/session/",

        "/recommend/",

        "/stats/",

        "/top/",

        "/likes/",

        "/analytics/",

        "/collection/"

    )

    return (

        path in exact_paths

        or path.startswith(prefixes)

    )


async def cleanup_loop(lock):

    while True:

        await asyncio.sleep(60)

        try:

            async with lock:

                removed = await asyncio.to_thread(
                    session_manager.cleanup_expired
                )

            if removed:

                logger.info(
                    "Expired %s cached sessions",
                    removed
                )

        except Exception:

            logger.exception(
                "Session cache cleanup failed"
            )


@asynccontextmanager
async def lifespan(app):

    app.state.session_lock = asyncio.Lock()

    cleanup_task = asyncio.create_task(

        cleanup_loop(
            app.state.session_lock
        )

    )

    logger.info("Session cache cleanup started")

    try:

        yield

    finally:

        cleanup_task.cancel()

        with suppress(asyncio.CancelledError):

            await cleanup_task

        session_manager.clear_cache()

        logger.info("Session cache cleanup stopped")


def configure_session_runtime(app):

    @app.middleware("http")
    async def protect_session_requests(
        request,
        call_next
    ):

        if not is_session_route(request.url.path):

            return await call_next(request)

        async with request.app.state.session_lock:

            return await call_next(request)
