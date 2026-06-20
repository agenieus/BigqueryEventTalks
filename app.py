import os
import re
import xml.etree.ElementTree as ET
import requests
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
NAMESPACES = {'atom': 'http://www.w3.org/2005/Atom'}

def parse_html_content(content_html):
    if not content_html:
        return []
    
    updates = []
    # Parse <h3>Type</h3> followed by its body
    pattern = r'<h3>(.*?)</h3>(.*?)(?=<h3>|$)'
    matches = re.findall(pattern, content_html, re.DOTALL)
    
    for update_type, body in matches:
        updates.append({
            'type': update_type.strip(),
            'body': body.strip()
        })
    
    if not updates:
        # Fallback if no <h3> tags are found
        updates.append({
            'type': 'Update',
            'body': content_html.strip()
        })
    return updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        # Parse XML
        root = ET.fromstring(response.content)
        entries = []
        
        for entry in root.findall('atom:entry', NAMESPACES):
            title = entry.find('atom:title', NAMESPACES)
            entry_id = entry.find('atom:id', NAMESPACES)
            updated = entry.find('atom:updated', NAMESPACES)
            link_elem = entry.find("atom:link[@rel='alternate']", NAMESPACES)
            if link_elem is None:
                link_elem = entry.find("atom:link", NAMESPACES)
            
            link = link_elem.get('href') if link_elem is not None else ''
            content_elem = entry.find('atom:content', NAMESPACES)
            content_html = content_elem.text if content_elem is not None else ''
            
            date_str = title.text if title is not None else ''
            iso_date = updated.text if updated is not None else ''
            
            updates = parse_html_content(content_html)
            
            entries.append({
                'id': entry_id.text if entry_id is not None else '',
                'title': date_str,
                'iso_date': iso_date,
                'link': link,
                'updates': updates
            })
            
        return jsonify({
            'status': 'success',
            'data': entries
        })
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
