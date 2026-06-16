import os
import json
import time
import requests
import hashlib
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

CACHE_FILE = 'releases_cache.json'
CACHE_DURATION = 3600  # 1 hour in seconds
FEED_URL = 'https://docs.cloud.google.com/feeds/bigquery-release-notes.xml'

def fetch_and_parse_feed():
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        # Parse XML
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        root = ET.fromstring(response.content)
        
        updates = []
        for entry in root.findall('atom:entry', ns):
            title_el = entry.find('atom:title', ns)
            id_el = entry.find('atom:id', ns)
            updated_el = entry.find('atom:updated', ns)
            link_el = entry.find('atom:link', ns)
            content_el = entry.find('atom:content', ns)
            
            date_str = title_el.text.strip() if title_el is not None else "Unknown Date"
            raw_date = updated_el.text.strip() if updated_el is not None else ""
            feed_link = link_el.attrib.get('href', 'https://cloud.google.com/bigquery/docs/release-notes') if link_el is not None else 'https://cloud.google.com/bigquery/docs/release-notes'
            
            content_html = content_el.text if content_el is not None else ""
            if not content_html:
                continue
                
            soup = BeautifulSoup(content_html, 'html.parser')
            current_category = "General"
            current_content = []
            
            for element in soup.contents:
                if element.name == 'h3':
                    if current_content:
                        html_str = ''.join(str(e) for e in current_content).strip()
                        text_str = BeautifulSoup(html_str, 'html.parser').get_text().strip()
                        if html_str:
                            update_id = hashlib.md5(f"{date_str}_{current_category}_{html_str[:50]}".encode('utf-8')).hexdigest()
                            updates.append({
                                'id': update_id,
                                'date': date_str,
                                'raw_date': raw_date,
                                'category': current_category,
                                'html_content': html_str,
                                'text_content': text_str,
                                'link': feed_link
                            })
                        current_content = []
                    current_category = element.get_text().strip()
                else:
                    if str(element).strip():
                        current_content.append(element)
                        
            if current_content:
                html_str = ''.join(str(e) for e in current_content).strip()
                text_str = BeautifulSoup(html_str, 'html.parser').get_text().strip()
                if html_str:
                    update_id = hashlib.md5(f"{date_str}_{current_category}_{html_str[:50]}".encode('utf-8')).hexdigest()
                    updates.append({
                        'id': update_id,
                        'date': date_str,
                        'raw_date': raw_date,
                        'category': current_category,
                        'html_content': html_str,
                        'text_content': text_str,
                        'link': feed_link
                    })
                    
        # Save cache
        cache_data = {
            'timestamp': time.time(),
            'updates': updates
        }
        with open(CACHE_FILE, 'w', encoding='utf-8') as f:
            json.dump(cache_data, f, ensure_ascii=False, indent=2)
            
        return updates, None
    except Exception as e:
        return None, str(e)

def get_updates(force_refresh=False):
    if not force_refresh and os.path.exists(CACHE_FILE):
        try:
            with open(CACHE_FILE, 'r', encoding='utf-8') as f:
                cache_data = json.load(f)
            
            # Check cache age
            if time.time() - cache_data.get('timestamp', 0) < CACHE_DURATION:
                return cache_data.get('updates', []), None
        except Exception as e:
            # If cache read fails, we will fall back to fetching
            pass
            
    return fetch_and_parse_feed()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def releases_api():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    updates, error = get_updates(force_refresh=force_refresh)
    if error:
        return jsonify({'error': error}), 500
    return jsonify({'updates': updates})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
