
from sqlalchemy import text
from backend.database import engine

try:
    with engine.connect() as connection:

        version = connection.execute(
            text("SELECT version()")
        ).scalar()

        database = connection.execute(
            text("SELECT current_database()")
        ).scalar()

        print("PostgreSQL connected successfully!")
        print("Database:", database)
        print("Version:", version)

except Exception as e:
    print("Database connection failed:")
    print(e)
    raise
