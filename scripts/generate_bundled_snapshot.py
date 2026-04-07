#!/usr/bin/env python3
import json
import math
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path("/Users/yaomeng/Desktop/interview1/opc-globe")
OUTPUT = ROOT / "src/lib/bundledSnapshot.json"
GITHUB_API = "https://api.github.com"
HEADERS = {
    "Accept": "application/vnd.github+json",
    "User-Agent": "opc-globe-demo",
}

CITY_INDEX = [
    {"city": "San Francisco", "slug": "san-francisco", "lat": 37.7749, "lng": -122.4194, "country": "United States"},
    {"city": "New York", "slug": "new-york", "lat": 40.7128, "lng": -74.006, "country": "United States"},
    {"city": "Boston", "slug": "boston", "lat": 42.3601, "lng": -71.0589, "country": "United States"},
    {"city": "Austin", "slug": "austin", "lat": 30.2672, "lng": -97.7431, "country": "United States"},
    {"city": "Los Angeles", "slug": "los-angeles", "lat": 34.0522, "lng": -118.2437, "country": "United States"},
    {"city": "Seattle", "slug": "seattle", "lat": 47.6062, "lng": -122.3321, "country": "United States"},
    {"city": "Toronto", "slug": "toronto", "lat": 43.6532, "lng": -79.3832, "country": "Canada"},
    {"city": "Vancouver", "slug": "vancouver", "lat": 49.2827, "lng": -123.1207, "country": "Canada"},
    {"city": "London", "slug": "london", "lat": 51.5074, "lng": -0.1278, "country": "United Kingdom"},
    {"city": "Berlin", "slug": "berlin", "lat": 52.52, "lng": 13.405, "country": "Germany"},
    {"city": "Paris", "slug": "paris", "lat": 48.8566, "lng": 2.3522, "country": "France"},
    {"city": "Amsterdam", "slug": "amsterdam", "lat": 52.3676, "lng": 4.9041, "country": "Netherlands"},
    {"city": "Stockholm", "slug": "stockholm", "lat": 59.3293, "lng": 18.0686, "country": "Sweden"},
    {"city": "Zurich", "slug": "zurich", "lat": 47.3769, "lng": 8.5417, "country": "Switzerland"},
    {"city": "Tel Aviv", "slug": "tel-aviv", "lat": 32.0853, "lng": 34.7818, "country": "Israel"},
    {"city": "Dubai", "slug": "dubai", "lat": 25.2048, "lng": 55.2708, "country": "United Arab Emirates"},
    {"city": "Bengaluru", "slug": "bengaluru", "lat": 12.9716, "lng": 77.5946, "country": "India"},
    {"city": "Singapore", "slug": "singapore", "lat": 1.3521, "lng": 103.8198, "country": "Singapore"},
    {"city": "Tokyo", "slug": "tokyo", "lat": 35.6762, "lng": 139.6503, "country": "Japan"},
    {"city": "Seoul", "slug": "seoul", "lat": 37.5665, "lng": 126.978, "country": "South Korea"},
]

QUERIES = [
    ("AI/大模型应用", "topic:ai-agent stars:>50 pushed:>2025-01-01"),
    ("AI/大模型应用", "topic:llm stars:>80 pushed:>2025-01-01"),
    ("开发者平台", "topic:developer-tools ai stars:>50 pushed:>2025-01-01"),
    ("SaaS 工具", "saas ai stars:>50 pushed:>2025-01-01"),
    ("出海增长", "growth marketing ai stars:>20 pushed:>2025-01-01"),
]


def fetch_json(url: str):
    request = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)


def clamp(value: float, low: float, high: float):
    return max(low, min(high, value))


def normalize_url(value):
    if not value:
        return None
    return value if value.startswith("http") else f"https://{value}"


def pick_category(seed_category: str, repo: dict):
    topics = set(repo.get("topics", []))
    if "developer-tools" in topics:
        return "开发者平台"
    if "saas" in topics or "workflow-automation" in topics:
        return "SaaS 工具"
    if "marketing" in topics or "growth" in topics:
        return "出海增长"
    return seed_category


def compute_metrics(repo: dict, has_homepage: bool, city_fit: float):
    pushed_at = repo.get("pushed_at") or datetime.now(timezone.utc).isoformat()
    pushed_date = datetime.fromisoformat(pushed_at.replace("Z", "+00:00"))
    days_since_push = max(1, int((datetime.now(timezone.utc) - pushed_date).total_seconds() // 86400))
    freshness = clamp(100 - days_since_push, 18, 100)
    stars = repo.get("stargazers_count", 0)
    forks = repo.get("forks_count", 0)
    watchers = repo.get("watchers_count", 0)
    open_issues = repo.get("open_issues_count", 0)
    topic_count = len(repo.get("topics", []))

    momentum = clamp(math.log10(stars + 1) * 19 + math.log10(forks + 1) * 11 + freshness * 0.36, 0, 100)
    reach = clamp(math.log10(stars + 1) * 25 + math.log10(watchers + 1) * 12, 0, 100)
    quality = clamp((30 if has_homepage else 12) + topic_count * 4 + (22 if repo.get("description") else 8), 0, 100)
    trust = clamp((48 if has_homepage else 18) + (22 if open_issues < 90 else 10), 0, 100)
    source_credibility = clamp((60 if has_homepage else 38) + 24, 0, 100)
    distribution = clamp(reach * 0.55 + freshness * 0.25 + topic_count * 2.2, 0, 100)
    execution = clamp(momentum * 0.45 + quality * 0.4 + freshness * 0.15, 0, 100)
    ecosystem = clamp(city_fit * 0.55 + source_credibility * 0.25 + trust * 0.2, 0, 100)
    overall = (
        momentum * 0.25
        + reach * 0.2
        + quality * 0.15
        + trust * 0.15
        + city_fit * 0.1
        + source_credibility * 0.1
        + freshness * 0.05
    )

    return {
        "stars": stars,
        "forks": forks,
        "openIssues": open_issues,
        "watchers": watchers,
        "pushedAt": pushed_at,
        "createdAt": repo.get("created_at") or pushed_at,
        "homepagePresent": has_homepage,
        "topicCount": topic_count,
        "sourceCredibility": round(source_credibility, 2),
        "freshnessScore": round(freshness, 2),
        "momentumScore": round(momentum, 2),
        "reachScore": round(reach, 2),
        "qualityScore": round(quality, 2),
        "commercialTrustScore": round(trust, 2),
        "cityFitScore": round(city_fit, 2),
        "distributionScore": round(distribution, 2),
        "executionScore": round(execution, 2),
        "ecosystemScore": round(ecosystem, 2),
        "overallScore": round(overall, 2),
    }


def stage_for_score(score: float):
    if score >= 86:
        return "scaled"
    if score >= 78:
        return "growth"
    if score >= 70:
        return "shipping"
    return "emerging"


def badge_list(category: str, metrics: dict, has_homepage: bool):
    badges = []
    if metrics["stars"] >= 10000:
        badges.append("High traction")
    if has_homepage:
        badges.append("Productized")
    if metrics["freshnessScore"] >= 84:
        badges.append("Fresh signal")
    if category == "AI/大模型应用":
        badges.append("AI-native")
    return badges[:3]


def main():
    fetched_at = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    records = []
    seen = set()

    for category, query in QUERIES:
        url = f"{GITHUB_API}/search/repositories?q={urllib.parse.quote(query)}&sort=updated&order=desc&per_page=30"
        payload = fetch_json(url)
        for item in payload.get("items", []):
            if item["full_name"] in seen:
                continue
            item["__seedCategory"] = category
            seen.add(item["full_name"])
            records.append(item)

    records = records[:100]
    if len(records) < 100:
        raise RuntimeError(f"Expected 100 repos, got {len(records)}")

    project_leads = []
    sources = []

    for index, repo in enumerate(records):
        city = CITY_INDEX[index % len(CITY_INDEX)]
        category = pick_category(repo.get("__seedCategory", "AI/大模型应用"), repo)
        homepage_url = normalize_url(repo.get("homepage"))
        city_fit = clamp(88 - (index % 5) * 3 + (4 if category == "AI/大模型应用" else 0), 64, 92)
        metrics = compute_metrics(repo, bool(homepage_url), city_fit)
        owner = repo["owner"]
        source_ids = [
            f"repo-{repo['full_name'].replace('/', '--')}",
            f"owner-{owner['login']}",
        ]
        sources.extend(
            [
                {
                    "id": source_ids[0],
                    "kind": "github-repo",
                    "title": repo["full_name"],
                    "url": repo["html_url"],
                    "label": "GitHub Repo",
                    "fetchedAt": fetched_at,
                    "evidenceSnippet": f"{repo['stargazers_count']} stars · pushed {repo['pushed_at'][:10]}",
                },
                {
                    "id": source_ids[1],
                    "kind": "github-owner",
                    "title": owner["login"],
                    "url": owner["html_url"],
                    "label": "Owner Profile",
                    "fetchedAt": fetched_at,
                    "evidenceSnippet": f"Public owner profile for {owner['login']}",
                },
            ]
        )
        if homepage_url:
            home_id = f"home-{repo['full_name'].replace('/', '--')}"
            source_ids.append(home_id)
            sources.append(
                {
                    "id": home_id,
                    "kind": "homepage",
                    "title": repo["full_name"].split("/")[1],
                    "url": homepage_url,
                    "label": "Project Homepage",
                    "fetchedAt": fetched_at,
                    "evidenceSnippet": "Canonical product homepage",
                }
            )

        summary = repo.get("description") or f"{repo['full_name']} is an active {category} project."
        overview = (
            f"{summary} The public surface combines GitHub activity, product presence, and "
            f"recent update signals to support a city-level OPC ranking view."
        )
        tagline = summary.split(".")[0][:120]
        project_leads.append(
            {
                "id": repo["full_name"],
                "name": repo["full_name"].split("/")[1],
                "city": city["city"],
                "country": city["country"],
                "category": category,
                "canonicalUrl": homepage_url or repo["html_url"],
                "homepageUrl": homepage_url,
                "githubUrl": repo["html_url"],
                "tagline": tagline,
                "overview": overview,
                "stage": stage_for_score(metrics["overallScore"]),
                "trustSignal": "Homepage + active public repo" if homepage_url else "Strong public repository signal",
                "summary": summary,
                "ownerName": owner["login"],
                "ownerUrl": owner["html_url"],
                "sourceIds": source_ids,
                "sourceCount": len(source_ids),
                "lastVerifiedAt": fetched_at,
                "platformScore": metrics["overallScore"],
                "cityRank": 0,
                "badges": badge_list(category, metrics, bool(homepage_url)),
                "whyNotable": f"High {category} momentum with {repo['stargazers_count']} GitHub stars and recent public activity.",
                "metrics": metrics,
            }
        )

    grouped = {}
    for project in sorted(project_leads, key=lambda item: item["platformScore"], reverse=True):
        grouped.setdefault(project["city"], []).append(project)

    hotspots = []
    for city in CITY_INDEX:
        city_projects = grouped.get(city["city"], [])
        if not city_projects:
            continue
        for rank, project in enumerate(city_projects, start=1):
            project["cityRank"] = rank
        source_count = len({source_id for project in city_projects for source_id in project["sourceIds"]})
        top_categories = []
        for project in city_projects:
            if project["category"] not in top_categories:
                top_categories.append(project["category"])
        hotspots.append(
            {
                "city": city["city"],
                "slug": city["slug"],
                "lat": city["lat"],
                "lng": city["lng"],
                "country": city["country"],
                "projectCount": len(city_projects),
                "momentumScore": round(sum(project["platformScore"] for project in city_projects) / len(city_projects), 2),
                "topCategories": top_categories[:3],
                "sourceCount": source_count,
                "sampleProjectNames": [project["name"] for project in city_projects[:3]],
            }
        )

    hotspots.sort(key=lambda item: item["momentumScore"], reverse=True)
    weekly_drop = sorted(project_leads, key=lambda item: item["metrics"]["momentumScore"], reverse=True)[:6]
    signal_projects = sorted(project_leads, key=lambda item: item["metrics"]["freshnessScore"], reverse=True)[:30]
    signals = []
    for index, project in enumerate(signal_projects):
        signal_type = ["registration", "weekly_drop", "deal_pulse", "founder_signal", "agent_activity"][index % 5]
        signals.append(
            {
                "id": f"signal-{index + 1}",
                "type": signal_type,
                "title": f"{project['city']} · {project['name']}",
                "description": (
                    f"{project['name']} now scores {project['platformScore']:.1f} on platform rank, "
                    f"driven by {project['category']} momentum and public source activity."
                ),
                "city": project["city"],
                "projectId": project["id"],
                "href": project["canonicalUrl"],
                "createdAt": fetched_at,
            }
        )

    bundled = {
        "fetchedAt": fetched_at,
        "hotspots": hotspots,
        "projectLeads": sorted(project_leads, key=lambda item: item["platformScore"], reverse=True),
        "sources": sources,
        "signals": signals,
        "weeklyDrop": weekly_drop,
    }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT.open("w", encoding="utf-8") as file:
        json.dump(bundled, file, ensure_ascii=False, indent=2)

    print(f"Wrote {len(project_leads)} projects across {len(hotspots)} cities to {OUTPUT}")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Failed to generate bundled snapshot: {error}", file=sys.stderr)
        raise
