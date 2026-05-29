import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "..", "resume_builder.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    conn = get_db()
    c = conn.cursor()

    c.executescript("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        full_name TEXT NOT NULL,
        phone TEXT,
        linkedin TEXT,
        github TEXT,
        portfolio TEXT,
        location TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS resumes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        file_path TEXT NOT NULL,
        original_filename TEXT NOT NULL,
        file_type TEXT NOT NULL,
        file_size_bytes INTEGER,
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS parsed_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        full_name TEXT,
        email TEXT,
        phone TEXT,
        linkedin TEXT,
        github TEXT,
        portfolio TEXT,
        location TEXT,
        summary TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_skills (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        skill_name TEXT NOT NULL,
        category TEXT,
        proficiency TEXT,
        FOREIGN KEY (profile_id) REFERENCES parsed_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_experience (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        company TEXT NOT NULL,
        role TEXT NOT NULL,
        location TEXT,
        start_date TEXT,
        end_date TEXT,
        is_current INTEGER DEFAULT 0,
        description TEXT,
        FOREIGN KEY (profile_id) REFERENCES parsed_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_education (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        institution TEXT NOT NULL,
        degree TEXT,
        field_of_study TEXT,
        start_year INTEGER,
        end_year INTEGER,
        gpa TEXT,
        coursework TEXT,
        description TEXT,
        FOREIGN KEY (profile_id) REFERENCES parsed_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        role TEXT,
        description TEXT,
        tech_stack TEXT,
        project_url TEXT,
        FOREIGN KEY (profile_id) REFERENCES parsed_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_certifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        issuer TEXT,
        issue_date TEXT,
        expiry_date TEXT,
        credential_id TEXT,
        credential_url TEXT,
        FOREIGN KEY (profile_id) REFERENCES parsed_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_publications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        publisher TEXT,
        date TEXT,
        url TEXT,
        co_authors TEXT,
        description TEXT,
        FOREIGN KEY (profile_id) REFERENCES parsed_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_awards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        issuer TEXT,
        date TEXT,
        description TEXT,
        FOREIGN KEY (profile_id) REFERENCES parsed_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_languages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        language TEXT NOT NULL,
        proficiency TEXT,
        FOREIGN KEY (profile_id) REFERENCES parsed_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS profile_volunteer (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        organization TEXT NOT NULL,
        role TEXT,
        location TEXT,
        start_date TEXT,
        end_date TEXT,
        description TEXT,
        FOREIGN KEY (profile_id) REFERENCES parsed_profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        tex_file TEXT NOT NULL,
        is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS job_descriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        job_title TEXT,
        company TEXT,
        raw_text TEXT NOT NULL,
        file_path TEXT,
        required_skills TEXT,
        preferred_skills TEXT,
        experience_years INTEGER,
        key_responsibilities TEXT,
        keywords TEXT,
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS api_keys (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        key_name TEXT DEFAULT 'Default',
        api_key TEXT NOT NULL,
        provider TEXT DEFAULT 'gemini',
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS generated_resumes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        job_description_id INTEGER,
        template_id INTEGER,
        content_json TEXT,
        pdf_path TEXT,
        ats_score REAL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    """)

    # Seed templates if empty
    c.execute("SELECT COUNT(*) FROM templates")
    if c.fetchone()[0] == 0:
        c.executemany("INSERT INTO templates (name, description, tex_file) VALUES (?, ?, ?)", [
            ("Modern Helvetica", "Clean modern look with grey tones and FontAwesome icons", "modern-helvetica.tex"),
            ("Classic Academic", "Traditional academic style with publications support", "classic-academic.tex"),
            ("Data Science Tech", "Blue accent, objective-driven layout for tech/data roles", "data-science-tech.tex"),
            ("Minimal ATS", "Simple ATS-friendly format, no fancy formatting", "minimal-ats.tex"),
            ("Competitive Tech", "BrickRed accent, awards and competitions focused", "competitive-tech.tex"),
        ])

    conn.commit()
    conn.close()
