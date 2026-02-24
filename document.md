# CAIS-EOP API Complete Documentation

## 📋 Table of Contents
1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Authentication & Authorization](#authentication--authorization)
4. [API Services](#api-services)
   - [NX1 Web Service](#nx1-web-service)
   - [NX1 Security Service](#nx1-security-service)
   - [E-SHOP API](#e-shop-api)
   - [NX1 Blob Service](#nx1-blob-service)
   - [RegiX Adapter](#regix-adapter)
5. [Environment URLs](#environment-urls)
6. [Getting Started](#getting-started)
7. [Use Cases for Procurement/Tendering](#use-cases-for-procurementtendering)
8. [Technical Implementation](#technical-implementation)
9. [Limitations & Compliance](#limitations--compliance)

---

## Overview

### What is CAIS-EOP?

**CAIS-EOP** (Централизирана автоматизирана информационна система „Електронни обществени поръчки") is Bulgaria's **Central Automated Information System for E-Procurement**. It's the official national platform for electronic public procurement mandated by Bulgarian law.

### Purpose
- **Government**: Contracting authorities publish and manage public tenders
- **Businesses**: Economic operators discover opportunities and submit bids
- **Compliance**: Ensures transparency and EU directive compliance (Directive 2014/55/EU)
- **E-invoicing**: Handles electronic invoicing for B2G transactions

### API Documentation Source
The documentation at **http://gonext.lol/** appears to be:
- **Reverse-engineered** from actual HTTP traffic from app.eop.bg
- **Unofficial** but based on real platform implementation
- **REST/JSON** based (not SOAP, contrary to older implementations)
- **Comprehensive** with 960+ documented endpoints

---

## System Architecture

### Technology Stack
- **Protocol**: REST/JSON (modern implementation)
- **Authentication**: IdentityServer4 (OAuth 2.0 / OpenID Connect)
- **File Storage**: Azure Blob Storage compatible
- **Integration**: RegiX (Bulgarian government data portal)
- **Framework**: ASP.NET Core (inferred from E-SHOP API)

### Three Main User Types
1. **Contracting Authorities** - Government entities publishing tenders
2. **Economic Operators** - Businesses bidding on contracts
3. **Administrators** - System/organization administrators

---

## Authentication & Authorization

### Primary Authentication Methods

#### 1. **JWT Bearer Token** (E-SHOP API, NX1 Web Service)
```http
Authorization: Bearer <JWT_TOKEN>
X-OrganizationGuid: <organization-guid>
X-UserGuid: <user-guid>
```

**How to Obtain Token:**
- Authenticate through IdentityServer4 endpoint
- Requires qualified electronic signature (QES) for registration
- Token used for all subsequent API calls

#### 2. **HMAC-SHA256 Signature** (NX1 Blob Service)
```http
Authorization: SharedKey <account>:<signature>
x-ms-date: <RFC1123-date>
x-ms-version: 2020-12-06
```
- Azure Blob Storage compatible authentication
- Used for file operations

#### 3. **RegiX AccessMatrix** (RegiX Adapter)
- Digital signature verification
- Government registry authentication
- Used for accessing official registry data

### Required Headers (General)
```http
Content-Type: application/json
Accept: application/json
X-OrganizationGuid: <your-organization-id>
X-UserGuid: <your-user-id>
Authorization: Bearer <jwt-token>
```

### Qualified Electronic Signature (QES)
- **Required for**: Initial registration, tender submissions, document signing
- **Provider**: Must be from EU Trusted List
- **Purpose**: Legal validity of electronic documents

---

## API Services

### NX1 Web Service
**The Core Procurement API** - 960+ endpoints across 23 categories

#### Key Capabilities

##### 1. **Tender Management**
- Create, update, publish tenders
- Define tender requirements and specifications
- Set schedules and deadlines
- Manage tender modifications
- Handle tender cancellations

**Example Endpoints:**
```
GET    /api/tenders                    # List all tenders
POST   /api/tenders                    # Create new tender
GET    /api/tenders/{id}               # Get tender details
PUT    /api/tenders/{id}               # Update tender
DELETE /api/tenders/{id}               # Cancel tender
POST   /api/tenders/search             # Search tenders with filters
GET    /api/tenders/public             # Get public tenders (no auth)
GET    /api/tenders/{id}/documents     # Get tender documents
POST   /api/tenders/{id}/publish       # Publish tender
```

##### 2. **Organization Management**
- Register organizations (contracting authorities or economic operators)
- Manage organization profiles
- Handle user roles and permissions
- Organization verification

**Example Endpoints:**
```
GET    /api/organizations              # List organizations
POST   /api/organizations              # Register organization
GET    /api/organizations/{id}         # Get organization details
PUT    /api/organizations/{id}         # Update organization
GET    /api/organizations/{id}/users   # Get organization users
POST   /api/organizations/{id}/invite  # Invite user to organization
```

##### 3. **Offer Submission & Evaluation**
- Submit bids/offers for tenders
- Encrypted offer storage until opening
- Evaluation workflows
- Price proposal handling
- Offer comparison and ranking

**Example Endpoints:**
```
POST   /api/offers                     # Submit offer
GET    /api/offers/{id}                # Get offer details
PUT    /api/offers/{id}                # Update offer (before deadline)
GET    /api/tenders/{id}/offers        # List offers for tender
POST   /api/offers/{id}/submit         # Final submission with signature
GET    /api/offers/{id}/status         # Check offer status
POST   /api/evaluation/create          # Create evaluation session
POST   /api/evaluation/{id}/decrypt    # Provide decryption key
```

##### 4. **Contract Execution**
- Award contracts
- Contract signing
- Contract modifications
- Performance monitoring
- Payment tracking

**Example Endpoints:**
```
POST   /api/contracts                  # Create contract
GET    /api/contracts/{id}             # Get contract details
PUT    /api/contracts/{id}             # Update contract
POST   /api/contracts/{id}/sign        # Sign contract
GET    /api/contracts/{id}/payments    # Track payments
POST   /api/contracts/{id}/amendments  # Submit amendments
```

##### 5. **Electronic Auctions**
- Create auction events
- Real-time bidding
- Automatic ranking
- Auction results

**Example Endpoints:**
```
POST   /api/auctions                   # Create auction
GET    /api/auctions/{id}              # Get auction details
POST   /api/auctions/{id}/bid          # Submit bid
GET    /api/auctions/{id}/results      # Get auction results
GET    /api/auctions/{id}/ranking      # Live ranking
```

##### 6. **Complaints & Disputes**
- File complaints
- Track complaint status
- Resolution workflows
- Appeals process

**Example Endpoints:**
```
POST   /api/complaints                 # File complaint
GET    /api/complaints/{id}            # Get complaint details
PUT    /api/complaints/{id}/respond    # Respond to complaint
GET    /api/complaints/{id}/timeline   # Complaint history
```

##### 7. **Control & Compliance**
- Mandatory control procedures
- PPA (Public Procurement Agency) oversight
- Random selection control
- Compliance reporting

**Example Endpoints:**
```
POST   /api/control/submit             # Submit for control
GET    /api/control/{id}/status        # Check control status
GET    /api/control/opinions           # Get PPA opinions
POST   /api/control/random-selection   # Random selection control
```

##### 8. **Search & Query**
- Advanced tender search
- Filter by CPV codes
- Date range queries
- Value range filtering
- Status-based searches

**Search Parameters:**
```json
{
  "cpvCodes": ["45000000", "71000000"],
  "publicationDateFrom": "2026-01-01",
  "publicationDateTo": "2026-12-31",
  "minValue": 10000,
  "maxValue": 1000000,
  "status": ["open", "published"],
  "contractingAuthority": "Ministry of...",
  "procedureType": ["open", "restricted"],
  "pageSize": 20,
  "pageNumber": 1
}
```

##### 9. **Nomenclatures & Configuration**
- CPV codes (Common Procurement Vocabulary)
- Procedure types
- Document types
- System dictionaries

**Example Endpoints:**
```
GET    /api/nomenclature/cpv           # Get CPV codes
GET    /api/nomenclature/procedures    # Get procedure types
GET    /api/nomenclature/documents     # Get document types
GET    /api/nomenclature/countries     # Get country codes
```

#### Complete Category List (23 Categories)
1. Tender Management
2. Organization Management
3. Offer Submission
4. Contract Execution
5. Electronic Auctions
6. Complaints & Disputes
7. Control & Compliance
8. User Management
9. Document Management
10. Communication/Messages
11. Buyer Profile
12. Public Procurement Register
13. Evaluation Workflows
14. Price Proposals
15. Market Consultations
16. Framework Agreements
17. Dynamic Purchasing Systems
18. E-Catalogues
19. Modification Notices
20. Results Publication
21. Statistics & Reporting
22. RegiX Integration
23. System Configuration

---

### NX1 Security Service
**Permission and Authorization Service** - 4 operations

#### Capabilities
- Check user permissions
- Validate access rights
- Role-based access control
- Organization-level permissions

**Example Endpoints:**
```
POST   /api/security/check-permission  # Check if user has permission
GET    /api/security/user-roles        # Get user roles
POST   /api/security/validate-access   # Validate access to resource
GET    /api/security/organization-permissions  # Get org permissions
```

**Permission Types:**
- View tenders
- Create tenders
- Submit offers
- Evaluate offers
- Sign contracts
- Manage users
- Access reports

---

### E-SHOP API
**E-commerce Platform** - 70+ endpoints, 16 controllers

#### Key Features

##### 1. **Product Catalog Management**
```
GET    /api/v1/products                # List products
POST   /api/v1/products                # Create product
GET    /api/v1/products/{id}           # Get product details
PUT    /api/v1/products/{id}           # Update product
DELETE /api/v1/products/{id}           # Delete product
GET    /api/v1/products/search         # Search products
```

##### 2. **Shopping Cart Operations**
```
GET    /api/v1/cart                    # Get user's cart
POST   /api/v1/cart/items              # Add item to cart
PUT    /api/v1/cart/items/{id}         # Update cart item
DELETE /api/v1/cart/items/{id}         # Remove from cart
POST   /api/v1/cart/clear              # Clear cart
```

##### 3. **Order Processing**
```
POST   /api/v1/orders                  # Create order
GET    /api/v1/orders/{id}             # Get order details
GET    /api/v1/orders/my-orders        # Get user's orders
PUT    /api/v1/orders/{id}/status      # Update order status
POST   /api/v1/orders/{id}/cancel      # Cancel order
```

**Order Types:**
- E-shop orders (standard purchases)
- Contract-based orders (framework agreements)

##### 4. **Payment Management**
```
POST   /api/v1/payments                # Create payment
GET    /api/v1/payments/{id}           # Get payment status
POST   /api/v1/payments/{id}/confirm   # Confirm payment
GET    /api/v1/orders/{id}/payments    # Get order payments
```

##### 5. **Category Management**
```
GET    /api/v1/categories              # List categories
POST   /api/v1/categories              # Create category
GET    /api/v1/categories/{id}         # Get category
PUT    /api/v1/categories/{id}         # Update category
DELETE /api/v1/categories/{id}         # Delete category
```

##### 6. **Manufacturer Management**
```
GET    /api/v1/manufacturers           # List manufacturers
POST   /api/v1/manufacturers           # Add manufacturer
GET    /api/v1/manufacturers/{id}      # Get manufacturer
PUT    /api/v1/manufacturers/{id}      # Update manufacturer
```

##### 7. **Discount & Promotion System**
```
GET    /api/v1/discounts               # List discounts
POST   /api/v1/discounts               # Create discount
GET    /api/v1/discounts/{id}          # Get discount
POST   /api/v1/discounts/validate      # Validate discount code
```

##### 8. **File Uploads**
```
POST   /api/v1/files/upload            # Upload file (up to 2GB)
GET    /api/v1/files/{id}              # Download file
DELETE /api/v1/files/{id}              # Delete file
```

**Supported File Types:**
- Product images (JPG, PNG, WebP)
- Documents (PDF, DOCX, XLSX)
- Maximum size: 2GB per file

##### 9. **Reporting**
```
GET    /api/v1/reports/external-control  # Excel export for control
GET    /api/v1/reports/sales           # Sales reports
GET    /api/v1/reports/orders          # Order reports
```

---

### NX1 Blob Service
**Azure Blob Storage Compatible API** - 15+ operations

#### Capabilities

##### 1. **Container Management**
```
GET    /{container}?restype=container&comp=list  # List containers
PUT    /{container}?restype=container            # Create container
GET    /{container}?restype=container&comp=acl   # Get container ACL
```

##### 2. **Blob Operations**
```
GET    /{container}/{blob}             # Download blob
PUT    /{container}/{blob}             # Upload blob
DELETE /{container}/{blob}             # Delete blob
HEAD   /{container}/{blob}             # Get blob metadata
```

##### 3. **Block Blob Support (Chunked Uploads)**
```
PUT    /{container}/{blob}?comp=block&blockid={id}      # Upload block
PUT    /{container}/{blob}?comp=blocklist               # Commit block list
GET    /{container}/{blob}?comp=blocklist               # Get block list
```

##### 4. **Blob Leasing (Concurrency Control)**
```
PUT    /{container}/{blob}?comp=lease                   # Acquire lease
PUT    /{container}/{blob}?comp=lease&action=release    # Release lease
PUT    /{container}/{blob}?comp=lease&action=renew      # Renew lease
PUT    /{container}/{blob}?comp=lease&action=break      # Break lease
```

##### 5. **Range Requests (Partial Downloads)**
```http
GET /{container}/{blob}
Range: bytes=0-1023
```

##### 6. **Batch Operations**
```
POST   /?comp=batch                    # Batch delete
```

#### Authentication Example (HMAC)
```python
import hmac
import hashlib
import base64
from datetime import datetime

def generate_signature(account_name, account_key, method, path, headers):
    string_to_sign = f"{method}\n"
    string_to_sign += f"{headers.get('Content-Encoding', '')}\n"
    string_to_sign += f"{headers.get('Content-Language', '')}\n"
    string_to_sign += f"{headers.get('Content-Length', '')}\n"
    string_to_sign += f"{headers.get('Content-MD5', '')}\n"
    string_to_sign += f"{headers.get('Content-Type', '')}\n"
    string_to_sign += f"{headers.get('Date', '')}\n"
    string_to_sign += f"{headers.get('If-Modified-Since', '')}\n"
    string_to_sign += f"{headers.get('If-Match', '')}\n"
    string_to_sign += f"{headers.get('If-None-Match', '')}\n"
    string_to_sign += f"{headers.get('If-Unmodified-Since', '')}\n"
    string_to_sign += f"{headers.get('Range', '')}\n"
    
    # Canonicalized headers
    string_to_sign += f"x-ms-date:{headers['x-ms-date']}\n"
    string_to_sign += f"x-ms-version:{headers['x-ms-version']}\n"
    
    # Canonicalized resource
    string_to_sign += f"/{account_name}{path}"
    
    signature = base64.b64encode(
        hmac.new(
            base64.b64decode(account_key),
            string_to_sign.encode('utf-8'),
            hashlib.sha256
        ).digest()
    ).decode('utf-8')
    
    return f"SharedKey {account_name}:{signature}"
```

---

### RegiX Adapter
**Bulgarian Government Data Portal Integration** - 1 main operation

#### Purpose
- Query official tender information from RegiX registry
- Digital signature verification
- Government data validation
- Cross-system data integrity

#### Search Capabilities
- **By УНП (Unique Procurement Number)**: Direct tender lookup
- **By Date Range**: Find tenders in time period
- **By CPV Codes**: Search by procurement category

#### SOAP Request Example
```xml
<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Header>
    <wsse:Security xmlns:wsse="http://schemas.xmlsoap.org/wssecurity">
      <wsse:DigitalSignature>...</wsse:DigitalSignature>
    </wsse:Security>
  </soap:Header>
  <soap:Body>
    <regix:SearchTenderRequest xmlns:regix="urn:regix">
      <УНП>123456789</УНП>
      <DateFrom>2026-01-01</DateFrom>
      <DateTo>2026-12-31</DateTo>
      <CPVCodes>
        <Code>45000000</Code>
        <Code>71000000</Code>
      </CPVCodes>
    </regix:SearchTenderRequest>
  </soap:Body>
</soap:Envelope>
```

---

## Environment URLs

### Development
```
Base URL: http://deveop.uslugi.io
```
- **Purpose**: Development and testing
- **Stability**: Unstable, frequent updates
- **Data**: Test data only

### Test
```
Base URL: https://testeop.uslugi.io
```
- **Purpose**: Pre-production testing
- **Stability**: More stable than dev
- **Data**: Test data, safe for integration testing
- **Recommended**: Start here for API development

### Production
```
Base URL: https://eop.egov.bg
Alternative: https://app.eop.bg
```
- **Purpose**: Live production system
- **Stability**: Highly stable
- **Data**: Real procurement data
- **Access**: Requires production credentials and QES

---

## Getting Started

### Step 1: Choose Environment
Start with **Test Environment** (https://testeop.uslugi.io)

### Step 2: Register Organization
1. Obtain a Qualified Electronic Signature (QES) from an EU-approved provider
2. Navigate to registration page
3. Choose user type:
   - **Economic Operator** (if bidding on tenders)
   - **Contracting Authority** (if publishing tenders)
   - **Administrator** (for system management)
4. Complete registration with QES

### Step 3: Obtain API Credentials
1. Log in to the platform
2. Navigate to API settings or developer section
3. Generate API credentials (if available via UI)
4. Alternative: Request credentials from CAIS-EOP technical support (0700 17 151)

### Step 4: Authenticate
```http
POST /connect/token HTTP/1.1
Host: testeop.uslugi.io
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&
client_id=YOUR_CLIENT_ID&
client_secret=YOUR_CLIENT_SECRET&
scope=nx1api
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "nx1api"
}
```

### Step 5: Make Your First API Call
```http
GET /api/tenders/public HTTP/1.1
Host: testeop.uslugi.io
Authorization: Bearer YOUR_ACCESS_TOKEN
Accept: application/json
```

### Step 6: Download OpenAPI Specifications
Visit http://gonext.lol/ and download:
- `nx1-web-service/openapi-real.yaml` - Real platform endpoints
- `nx1-web-service/openapi.yaml` - Comprehensive documentation
- `nx1-security-service/openapi.yaml` - Security endpoints
- `e-shop/openapi.yaml` - E-shop endpoints
- `nx1-blob/openapi.yaml` - Blob storage endpoints
- `regix-adapter/openapi.yaml` - RegiX integration

### Step 7: Generate SDK
Use OpenAPI Generator to create client libraries:

**TypeScript:**
```bash
openapi-generator-cli generate \
  -i nx1-web-service/openapi-real.yaml \
  -g typescript-axios \
  -o ./clients/typescript
```

**Python:**
```bash
openapi-generator-cli generate \
  -i nx1-web-service/openapi-real.yaml \
  -g python \
  -o ./clients/python
```

**C#:**
```bash
openapi-generator-cli generate \
  -i nx1-web-service/openapi-real.yaml \
  -g csharp-netcore \
  -o ./clients/csharp
```

**Java:**
```bash
openapi-generator-cli generate \
  -i nx1-web-service/openapi-real.yaml \
  -g java \
  -o ./clients/java
```

---

## Use Cases for Procurement/Tendering

### Use Case 1: Finding Open Tender Opportunities

#### Objective
Discover and monitor public procurement opportunities matching your business profile.

#### Implementation Steps

**1. Search for Tenders by CPV Code**
```http
POST /api/tenders/search HTTP/1.1
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

{
  "cpvCodes": ["45000000", "45100000"],
  "status": ["published", "open"],
  "publicationDateFrom": "2026-02-01",
  "minValue": 50000,
  "pageSize": 50,
  "sortBy": "publicationDate",
  "sortOrder": "desc"
}
```

**2. Get Tender Details**
```http
GET /api/tenders/{tender-id} HTTP/1.1
Authorization: Bearer YOUR_TOKEN
```

**3. Download Tender Documents**
```http
GET /api/tenders/{tender-id}/documents HTTP/1.1
Authorization: Bearer YOUR_TOKEN
```

**4. Monitor Deadlines**
```http
GET /api/tenders/my-watched HTTP/1.1
Authorization: Bearer YOUR_TOKEN
X-OrganizationGuid: YOUR_ORG_GUID
```

#### Python Example
```python
import requests
from datetime import datetime, timedelta

class TenderFinder:
    def __init__(self, base_url, token, org_guid):
        self.base_url = base_url
        self.headers = {
            'Authorization': f'Bearer {token}',
            'Content-Type': 'application/json',
            'X-OrganizationGuid': org_guid
        }
    
    def search_tenders(self, cpv_codes, min_value=None):
        """Search for tenders matching CPV codes and minimum value"""
        payload = {
            'cpvCodes': cpv_codes,
            'status': ['published', 'open'],
            'publicationDateFrom': datetime.now().isoformat(),
            'publicationDateTo': (datetime.now() + timedelta(days=90)).isoformat(),
            'pageSize': 100
        }
        
        if min_value:
            payload['minValue'] = min_value
        
        response = requests.post(
            f'{self.base_url}/api/tenders/search',
            json=payload,
            headers=self.headers
        )
        
        return response.json()
    
    def get_tender_details(self, tender_id):
        """Get complete tender information"""
        response = requests.get(
            f'{self.base_url}/api/tenders/{tender_id}',
            headers=self.headers
        )
        return response.json()
    
    def download_documents(self, tender_id, save_path):
        """Download all tender documents"""
        response = requests.get(
            f'{self.base_url}/api/tenders/{tender_id}/documents',
            headers=self.headers
        )
        
        documents = response.json()
        for doc in documents:
            doc_response = requests.get(
                f"{self.base_url}{doc['downloadUrl']}",
                headers=self.headers
            )
            
            filename = f"{save_path}/{doc['name']}"
            with open(filename, 'wb') as f:
                f.write(doc_response.content)

# Usage
finder = TenderFinder(
    'https://testeop.uslugi.io',
    'your-jwt-token',
    'your-org-guid'
)

# Find construction tenders above 100k EUR
tenders = finder.search_tenders(
    cpv_codes=['45000000'],
    min_value=100000
)

for tender in tenders['results']:
    print(f"Tender: {tender['title']}")
    print(f"Value: {tender['estimatedValue']} EUR")
    print(f"Deadline: {tender['submissionDeadline']}")
    print("---")
```

---

### Use Case 2: Submitting a Tender Offer

#### Objective
Prepare and submit an encrypted offer for a specific tender.

#### Implementation Steps

**1. Get Tender Requirements**
```http
GET /api/tenders/{tender-id}/requirements HTTP/1.1
Authorization: Bearer YOUR_TOKEN
```

**2. Create Draft Offer**
```http
POST /api/offers HTTP/1.1
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN
X-OrganizationGuid: YOUR_ORG_GUID
X-UserGuid: YOUR_USER_GUID

{
  "tenderId": "tender-id",
  "offerType": "bid",
  "technicalProposal": {
    "description": "Our technical approach...",
    "methodology": "...",
    "timeline": "..."
  },
  "financialProposal": {
    "totalValue": 150000.00,
    "currency": "BGN",
    "breakdown": [...]
  },
  "documents": [
    {
      "type": "technical_specification",
      "blobId": "uploaded-document-id"
    }
  ]
}
```

**3. Upload Supporting Documents**
```http
PUT /blob-container/offer-documents/{document-name} HTTP/1.1
Authorization: SharedKey account:signature
x-ms-blob-type: BlockBlob
Content-Type: application/pdf

[Binary document data]
```

**4. Review and Validate Offer**
```http
POST /api/offers/{offer-id}/validate HTTP/1.1
Authorization: Bearer YOUR_TOKEN
```

**5. Sign and Submit Offer**
```http
POST /api/offers/{offer-id}/submit HTTP/1.1
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

{
  "digitalSignature": "base64-encoded-signature",
  "signingCertificate": "base64-encoded-certificate",
  "encryptionKey": "public-key-for-decryption"
}
```

**6. Verify Submission**
```http
GET /api/offers/{offer-id}/status HTTP/1.1
Authorization: Bearer YOUR_TOKEN
```

#### JavaScript Example (Node.js)
```javascript
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

class OfferSubmitter {
    constructor(baseUrl, token, orgGuid, userGuid) {
        this.client = axios.create({
            baseURL: baseUrl,
            headers: {
                'Authorization': `Bearer ${token}`,
                'X-OrganizationGuid': orgGuid,
                'X-UserGuid': userGuid
            }
        });
    }

    async createOffer(tenderId, offerData) {
        const response = await this.client.post('/api/offers', {
            tenderId: tenderId,
            ...offerData
        });
        return response.data;
    }

    async uploadDocument(filePath, documentType) {
        const form = new FormData();
        form.append('file', fs.createReadStream(filePath));
        form.append('type', documentType);

        const response = await this.client.post('/api/files/upload', form, {
            headers: form.getHeaders()
        });
        return response.data.blobId;
    }

    async validateOffer(offerId) {
        const response = await this.client.post(`/api/offers/${offerId}/validate`);
        return response.data;
    }

    async submitOffer(offerId, signature, certificate) {
        const response = await this.client.post(`/api/offers/${offerId}/submit`, {
            digitalSignature: signature,
            signingCertificate: certificate
        });
        return response.data;
    }

    async checkStatus(offerId) {
        const response = await this.client.get(`/api/offers/${offerId}/status`);
        return response.data;
    }
}

// Usage
async function submitTenderOffer() {
    const submitter = new OfferSubmitter(
        'https://testeop.uslugi.io',
        'jwt-token',
        'org-guid',
        'user-guid'
    );

    try {
        // 1. Upload documents
        const techDocId = await submitter.uploadDocument(
            './technical-proposal.pdf',
            'technical_specification'
        );

        // 2. Create offer
        const offer = await submitter.createOffer('tender-123', {
            offerType: 'bid',
            technicalProposal: {
                description: 'Our approach...'
            },
            financialProposal: {
                totalValue: 150000,
                currency: 'BGN'
            },
            documents: [
                { type: 'technical_specification', blobId: techDocId }
            ]
        });

        console.log('Offer created:', offer.id);

        // 3. Validate
        const validation = await submitter.validateOffer(offer.id);
        if (!validation.isValid) {
            console.error('Validation errors:', validation.errors);
            return;
        }

        // 4. Sign and submit
        const signature = signWithQES(offer); // Your QES signing function
        const result = await submitter.submitOffer(
            offer.id,
            signature.digitalSignature,
            signature.certificate
        );

        console.log('Offer submitted successfully:', result);

        // 5. Monitor status
        const status = await submitter.checkStatus(offer.id);
        console.log('Current status:', status);

    } catch (error) {
        console.error('Error submitting offer:', error.response?.data || error.message);
    }
}
```

---

### Use Case 3: Automated Tender Monitoring

#### Objective
Create an automated system to monitor tenders and receive notifications.

#### Implementation Approach

**1. Set Up Monitoring Filters**
```http
POST /api/monitoring/watchlist HTTP/1.1
Content-Type: application/json

{
  "name": "IT Services Monitoring",
  "filters": {
    "cpvCodes": ["72000000", "72200000"],
    "minValue": 50000,
    "maxValue": 500000,
    "regions": ["Sofia", "Plovdiv"],
    "procedureTypes": ["open", "restricted"]
  },
  "notifications": {
    "email": true,
    "frequency": "daily"
  }
}
```

**2. Polling Implementation (Python)**
```python
import time
import requests
from datetime import datetime, timedelta

class TenderMonitor:
    def __init__(self, config):
        self.base_url = config['base_url']
        self.token = config['token']
        self.org_guid = config['org_guid']
        self.watch_filters = config['filters']
        self.check_interval = config.get('interval', 3600)  # 1 hour default
        
    def get_new_tenders(self, since_timestamp):
        """Fetch tenders published since last check"""
        response = requests.post(
            f'{self.base_url}/api/tenders/search',
            json={
                **self.watch_filters,
                'publicationDateFrom': since_timestamp.isoformat(),
                'status': ['published', 'open']
            },
            headers={
                'Authorization': f'Bearer {self.token}',
                'Content-Type': 'application/json'
            }
        )
        return response.json()
    
    def analyze_tender(self, tender):
        """Analyze if tender matches criteria"""
        score = 0
        reasons = []
        
        # Check value range
        if tender.get('estimatedValue'):
            if self.watch_filters['minValue'] <= tender['estimatedValue'] <= self.watch_filters['maxValue']:
                score += 10
                reasons.append('Value in range')
        
        # Check CPV match
        tender_cpvs = set(tender.get('cpvCodes', []))
        filter_cpvs = set(self.watch_filters['cpvCodes'])
        if tender_cpvs & filter_cpvs:
            score += 20
            reasons.append(f'CPV match: {tender_cpvs & filter_cpvs}')
        
        # Calculate days until deadline
        deadline = datetime.fromisoformat(tender['submissionDeadline'])
        days_left = (deadline - datetime.now()).days
        
        return {
            'score': score,
            'reasons': reasons,
            'days_until_deadline': days_left,
            'should_alert': score >= 15 and days_left >= 7
        }
    
    def send_alert(self, tender, analysis):
        """Send notification about matching tender"""
        # Implement your notification method (email, Slack, etc.)
        print(f"\n🔔 NEW TENDER ALERT!")
        print(f"Title: {tender['title']}")
        print(f"Value: {tender.get('estimatedValue', 'N/A')} BGN")
        print(f"Deadline: {tender['submissionDeadline']}")
        print(f"Score: {analysis['score']}")
        print(f"Reasons: {', '.join(analysis['reasons'])}")
        print(f"Days left: {analysis['days_until_deadline']}")
        print(f"URL: https://eop.egov.bg/tenders/{tender['id']}")
        print("---")
    
    def run(self):
        """Main monitoring loop"""
        last_check = datetime.now() - timedelta(hours=24)
        
        while True:
            try:
                print(f"Checking for new tenders since {last_check}...")
                
                result = self.get_new_tenders(last_check)
                tenders = result.get('results', [])
                
                print(f"Found {len(tenders)} new tenders")
                
                for tender in tenders:
                    analysis = self.analyze_tender(tender)
                    if analysis['should_alert']:
                        self.send_alert(tender, analysis)
                
                last_check = datetime.now()
                
                print(f"Next check in {self.check_interval} seconds")
                time.sleep(self.check_interval)
                
            except Exception as e:
                print(f"Error: {e}")
                time.sleep(60)  # Wait 1 minute on error

# Configuration
config = {
    'base_url': 'https://testeop.uslugi.io',
    'token': 'your-jwt-token',
    'org_guid': 'your-org-guid',
    'interval': 3600,  # Check every hour
    'filters': {
        'cpvCodes': ['72000000', '45000000'],
        'minValue': 50000,
        'maxValue': 1000000
    }
}

# Run monitor
monitor = TenderMonitor(config)
monitor.run()
```

---

### Use Case 4: Tender Evaluation Workflow

#### Objective
Automate the evaluation process for received offers.

**For Contracting Authorities Only**

#### Steps

**1. Get All Offers for Tender**
```http
GET /api/tenders/{tender-id}/offers HTTP/1.1
Authorization: Bearer YOUR_TOKEN
```

**2. Create Evaluation Committee**
```http
POST /api/evaluation/committees HTTP/1.1
Content-Type: application/json

{
  "tenderId": "tender-id",
  "chairman": "user-guid-1",
  "members": ["user-guid-2", "user-guid-3", "user-guid-4"],
  "evaluationCriteria": [
    {
      "name": "Technical Quality",
      "weight": 60,
      "type": "scored"
    },
    {
      "name": "Price",
      "weight": 40,
      "type": "lowest_wins"
    }
  ]
}
```

**3. Decrypt Offers (After Deadline)**
```http
POST /api/evaluation/{evaluation-id}/decrypt HTTP/1.1
Content-Type: application/json

{
  "privateKey": "committee-private-key",
  "timestamp": "2026-02-15T10:00:00Z"
}
```

**4. Score Offers**
```http
POST /api/evaluation/{evaluation-id}/score HTTP/1.1
Content-Type: application/json

{
  "offerId": "offer-123",
  "criterion": "Technical Quality",
  "score": 85,
  "comments": "Strong technical approach...",
  "evaluatorId": "user-guid-2"
}
```

**5. Calculate Rankings**
```http
GET /api/evaluation/{evaluation-id}/rankings HTTP/1.1
Authorization: Bearer YOUR_TOKEN
```

**6. Publish Results**
```http
POST /api/evaluation/{evaluation-id}/publish HTTP/1.1
Content-Type: application/json

{
  "winningOfferId": "offer-123",
  "notification": true
}
```

---

### Use Case 5: Contract Management

#### Objective
Manage awarded contracts through execution phase.

#### Contract Lifecycle

**1. Create Contract from Winning Offer**
```http
POST /api/contracts HTTP/1.1
Content-Type: application/json

{
  "tenderId": "tender-id",
  "offerId": "winning-offer-id",
  "contractDetails": {
    "value": 150000,
    "startDate": "2026-03-01",
    "endDate": "2026-12-31",
    "paymentTerms": "monthly",
    "performanceGuarantee": 10000
  }
}
```

**2. Sign Contract (Both Parties)**
```http
POST /api/contracts/{contract-id}/sign HTTP/1.1
Content-Type: application/json

{
  "partyType": "contractor",
  "digitalSignature": "signature-data",
  "signingCertificate": "certificate-data",
  "timestamp": "2026-02-20T14:30:00Z"
}
```

**3. Submit Progress Reports**
```http
POST /api/contracts/{contract-id}/progress HTTP/1.1
Content-Type: application/json

{
  "reportDate": "2026-04-01",
  "completionPercentage": 25,
  "description": "Completed phase 1...",
  "documents": ["report-blob-id"]
}
```

**4. Request Payment**
```http
POST /api/contracts/{contract-id}/invoices HTTP/1.1
Content-Type: application/json

{
  "invoiceNumber": "INV-2026-001",
  "amount": 37500,
  "description": "Monthly payment #1",
  "invoiceDocument": "blob-id"
}
```

**5. Track Payment Status**
```http
GET /api/contracts/{contract-id}/payments HTTP/1.1
Authorization: Bearer YOUR_TOKEN
```

**6. Handle Amendments**
```http
POST /api/contracts/{contract-id}/amendments HTTP/1.1
Content-Type: application/json

{
  "amendmentType": "extension",
  "description": "Extend contract by 3 months",
  "newEndDate": "2027-03-31",
  "justification": "Additional scope requested...",
  "requiresApproval": true
}
```

---

## Technical Implementation

### Complete Python Client Example

```python
import requests
import json
from datetime import datetime
from typing import List, Dict, Optional
import base64
import hashlib

class CAISEOPClient:
    """Complete CAIS-EOP API Client"""
    
    def __init__(self, base_url: str, client_id: str, client_secret: str, 
                 org_guid: str, user_guid: str):
        self.base_url = base_url
        self.client_id = client_id
        self.client_secret = client_secret
        self.org_guid = org_guid
        self.user_guid = user_guid
        self.token = None
        self.token_expires = None
        
    def authenticate(self):
        """Obtain JWT token from IdentityServer4"""
        response = requests.post(
            f"{self.base_url}/connect/token",
            data={
                'grant_type': 'client_credentials',
                'client_id': self.client_id,
                'client_secret': self.client_secret,
                'scope': 'nx1api'
            },
            headers={'Content-Type': 'application/x-www-form-urlencoded'}
        )
        
        if response.status_code == 200:
            data = response.json()
            self.token = data['access_token']
            self.token_expires = datetime.now().timestamp() + data['expires_in']
            return True
        else:
            raise Exception(f"Authentication failed: {response.text}")
    
    def _get_headers(self, extra_headers: Dict = None) -> Dict:
        """Build request headers with auth token"""
        if not self.token or datetime.now().timestamp() >= self.token_expires:
            self.authenticate()
        
        headers = {
            'Authorization': f'Bearer {self.token}',
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-OrganizationGuid': self.org_guid,
            'X-UserGuid': self.user_guid
        }
        
        if extra_headers:
            headers.update(extra_headers)
        
        return headers
    
    def _request(self, method: str, endpoint: str, **kwargs) -> Dict:
        """Make HTTP request with automatic token refresh"""
        headers = self._get_headers(kwargs.pop('headers', None))
        
        response = requests.request(
            method,
            f"{self.base_url}{endpoint}",
            headers=headers,
            **kwargs
        )
        
        response.raise_for_status()
        return response.json() if response.content else {}
    
    # ============ TENDER OPERATIONS ============
    
    def search_tenders(self, filters: Dict) -> Dict:
        """Search for tenders with filters"""
        return self._request('POST', '/api/tenders/search', json=filters)
    
    def get_tender(self, tender_id: str) -> Dict:
        """Get tender details by ID"""
        return self._request('GET', f'/api/tenders/{tender_id}')
    
    def get_public_tenders(self, page: int = 1, page_size: int = 20) -> Dict:
        """Get public tenders (no auth required)"""
        response = requests.get(
            f"{self.base_url}/api/tenders/public",
            params={'page': page, 'pageSize': page_size}
        )
        return response.json()
    
    def create_tender(self, tender_data: Dict) -> Dict:
        """Create new tender (contracting authority only)"""
        return self._request('POST', '/api/tenders', json=tender_data)
    
    def update_tender(self, tender_id: str, updates: Dict) -> Dict:
        """Update existing tender"""
        return self._request('PUT', f'/api/tenders/{tender_id}', json=updates)
    
    def publish_tender(self, tender_id: str) -> Dict:
        """Publish tender to public register"""
        return self._request('POST', f'/api/tenders/{tender_id}/publish')
    
    def get_tender_documents(self, tender_id: str) -> List[Dict]:
        """Get all documents for a tender"""
        return self._request('GET', f'/api/tenders/{tender_id}/documents')
    
    # ============ OFFER OPERATIONS ============
    
    def create_offer(self, offer_data: Dict) -> Dict:
        """Create new offer/bid"""
        return self._request('POST', '/api/offers', json=offer_data)
    
    def get_offer(self, offer_id: str) -> Dict:
        """Get offer details"""
        return self._request('GET', f'/api/offers/{offer_id}')
    
    def update_offer(self, offer_id: str, updates: Dict) -> Dict:
        """Update offer before submission"""
        return self._request('PUT', f'/api/offers/{offer_id}', json=updates)
    
    def validate_offer(self, offer_id: str) -> Dict:
        """Validate offer before submission"""
        return self._request('POST', f'/api/offers/{offer_id}/validate')
    
    def submit_offer(self, offer_id: str, signature_data: Dict) -> Dict:
        """Submit offer with digital signature"""
        return self._request('POST', f'/api/offers/{offer_id}/submit', 
                           json=signature_data)
    
    def get_offer_status(self, offer_id: str) -> Dict:
        """Check offer submission status"""
        return self._request('GET', f'/api/offers/{offer_id}/status')
    
    def get_tender_offers(self, tender_id: str) -> List[Dict]:
        """Get all offers for a tender (authority only)"""
        return self._request('GET', f'/api/tenders/{tender_id}/offers')
    
    # ============ CONTRACT OPERATIONS ============
    
    def create_contract(self, contract_data: Dict) -> Dict:
        """Create contract from winning offer"""
        return self._request('POST', '/api/contracts', json=contract_data)
    
    def get_contract(self, contract_id: str) -> Dict:
        """Get contract details"""
        return self._request('GET', f'/api/contracts/{contract_id}')
    
    def sign_contract(self, contract_id: str, signature_data: Dict) -> Dict:
        """Sign contract with digital signature"""
        return self._request('POST', f'/api/contracts/{contract_id}/sign',
                           json=signature_data)
    
    def submit_progress_report(self, contract_id: str, report_data: Dict) -> Dict:
        """Submit contract progress report"""
        return self._request('POST', f'/api/contracts/{contract_id}/progress',
                           json=report_data)
    
    def submit_invoice(self, contract_id: str, invoice_data: Dict) -> Dict:
        """Submit invoice for payment"""
        return self._request('POST', f'/api/contracts/{contract_id}/invoices',
                           json=invoice_data)
    
    def get_contract_payments(self, contract_id: str) -> List[Dict]:
        """Get payment history for contract"""
        return self._request('GET', f'/api/contracts/{contract_id}/payments')
    
    def create_amendment(self, contract_id: str, amendment_data: Dict) -> Dict:
        """Create contract amendment"""
        return self._request('POST', f'/api/contracts/{contract_id}/amendments',
                           json=amendment_data)
    
    # ============ ORGANIZATION OPERATIONS ============
    
    def get_organization(self, org_id: str) -> Dict:
        """Get organization details"""
        return self._request('GET', f'/api/organizations/{org_id}')
    
    def update_organization(self, org_id: str, updates: Dict) -> Dict:
        """Update organization profile"""
        return self._request('PUT', f'/api/organizations/{org_id}', json=updates)
    
    def get_organization_users(self, org_id: str) -> List[Dict]:
        """Get users in organization"""
        return self._request('GET', f'/api/organizations/{org_id}/users')
    
    def invite_user(self, org_id: str, email: str, role: str) -> Dict:
        """Invite user to organization"""
        return self._request('POST', f'/api/organizations/{org_id}/invite',
                           json={'email': email, 'role': role})
    
    # ============ CPV / NOMENCLATURE ============
    
    def get_cpv_codes(self, search: str = None) -> List[Dict]:
        """Get CPV codes, optionally filtered"""
        params = {'search': search} if search else {}
        return self._request('GET', '/api/nomenclature/cpv', params=params)
    
    def get_procedure_types(self) -> List[Dict]:
        """Get available procedure types"""
        return self._request('GET', '/api/nomenclature/procedures')
    
    # ============ FILE OPERATIONS ============
    
    def upload_file(self, file_path: str, file_type: str = None) -> Dict:
        """Upload file to blob storage"""
        with open(file_path, 'rb') as f:
            files = {'file': f}
            data = {'type': file_type} if file_type else {}
            
            headers = self._get_headers()
            headers.pop('Content-Type')  # Let requests set multipart
            
            response = requests.post(
                f"{self.base_url}/api/files/upload",
                files=files,
                data=data,
                headers=headers
            )
            
            response.raise_for_status()
            return response.json()
    
    def download_file(self, file_id: str, save_path: str):
        """Download file from blob storage"""
        response = requests.get(
            f"{self.base_url}/api/files/{file_id}",
            headers=self._get_headers(),
            stream=True
        )
        
        response.raise_for_status()
        
        with open(save_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)


# ============ USAGE EXAMPLE ============

if __name__ == '__main__':
    # Initialize client
    client = CAISEOPClient(
        base_url='https://testeop.uslugi.io',
        client_id='your-client-id',
        client_secret='your-client-secret',
        org_guid='your-org-guid',
        user_guid='your-user-guid'
    )
    
    # Search for construction tenders
    tenders = client.search_tenders({
        'cpvCodes': ['45000000'],
        'status': ['open', 'published'],
        'minValue': 100000,
        'pageSize': 10
    })
    
    print(f"Found {len(tenders['results'])} tenders")
    
    for tender in tenders['results']:
        print(f"\nTender: {tender['title']}")
        print(f"Value: {tender.get('estimatedValue', 'N/A')} BGN")
        print(f"Deadline: {tender['submissionDeadline']}")
        
        # Get full details
        details = client.get_tender(tender['id'])
        print(f"Description: {details['description'][:100]}...")
        
        # Download documents
        docs = client.get_tender_documents(tender['id'])
        print(f"Documents: {len(docs)}")
```

---

## Limitations & Compliance

### Rate Limits
- **Unknown**: Specific rate limits not documented in gonext.lol
- **Recommendation**: Implement exponential backoff
- **Best Practice**: Cache responses where appropriate

### Data Retention
- **Documents**: 6 years (legal requirement)
- **E-invoices**: 6 years (legal requirement)
- **Audit logs**: Compliance with Bulgarian procurement law

### Legal Requirements

#### For Economic Operators (Bidders)
1. **QES Required**: Must have Qualified Electronic Signature
2. **Registration**: Must register in CAIS-EOP before bidding
3. **Encryption**: Offers stored encrypted until official opening
4. **Deadlines**: Strict adherence to submission deadlines
5. **Amendments**: Can modify offers before deadline only

#### For Contracting Authorities
1. **Mandatory Use**: As of November 1, 2019, all must use CAIS-EOP
2. **Transparency**: All tenders must be publicly accessible
3. **Evaluation**: Documented evaluation process required
4. **PPA Control**: Subject to Public Procurement Agency oversight
5. **Publication**: Results must be published in system

### Security Considerations

1. **TLS/HTTPS**: All production traffic must use HTTPS
2. **Token Security**: 
   - Store tokens securely
   - Never commit to version control
   - Rotate credentials regularly
3. **Digital Signatures**: 
   - Use approved QES providers
   - Validate certificates
   - Time-stamping for legal validity
4. **Data Privacy**: 
   - GDPR compliance required
   - Personal data handling regulations
   - Encrypted storage of sensitive info

### System Availability
- **Support Hours**: Customer Service Center 0700 17 151
- **Maintenance Windows**: Check official portal for scheduled maintenance
- **Backup Access**: Web interface available if API fails

### Compliance with EU Directives
- **Directive 2014/55/EU**: E-invoicing compliance
- **EN-16931**: European standard for e-invoicing format
- **eIDAS Regulation**: Electronic signatures and trust services

---

## Additional Resources

### Official Resources
- **Production Platform**: https://eop.egov.bg
- **Public Procurement Portal**: https://www2.aop.bg/en/
- **Customer Service**: +359 700 17 151
- **Public Procurement Agency**: Official oversight body

### API Documentation
- **gonext.lol**: http://gonext.lol/ (unofficial but comprehensive)
- **OpenAPI Specs**: Available for download on gonext.lol
- **Swagger UI**: View interactive documentation

### Tools & SDKs
- **OpenAPI Generator**: Generate client SDKs in any language
- **Swagger Editor**: Edit and validate OpenAPI specs online
- **Redocly**: Alternative API documentation viewer

### Development Tools
- **Docker**: Run Swagger UI locally
- **Postman**: API testing and collection sharing
- **Insomnia**: Alternative REST client

### Learning Resources
- **CAIS EOP User Manuals**: 
  - Buyers Manual (for contracting authorities)
  - Economic Operators Manual (for bidders)
- **Video Tutorials**: Registration and usage guides
- **FAQ Section**: Common questions answered

---

## Summary

### Key Takeaways

1. **CAIS-EOP is Real**: Official Bulgarian government e-procurement platform
2. **REST/JSON API**: Modern API replacing older SOAP implementations
3. **960+ Endpoints**: Comprehensive coverage of procurement lifecycle
4. **QES Required**: Digital signatures mandatory for legal validity
5. **Three Environments**: Dev, Test, Production available
6. **Well-Documented**: Despite being reverse-engineered, documentation is detailed
7. **Compliance Focused**: Meets EU directives and Bulgarian law requirements

### Best Practices for Procurement Opportunities

1. **Start with Test Environment**: Use https://testeop.uslugi.io for development
2. **Automate Monitoring**: Set up scheduled searches for relevant CPV codes
3. **Filter Strategically**: Use value ranges, dates, and regions to focus
4. **Track Deadlines**: Implement deadline monitoring and alerts
5. **Prepare Templates**: Have standard documents ready for quick submission
6. **Validate Early**: Use validation endpoints before final submission
7. **Monitor Status**: Regularly check offer and contract statuses
8. **Document Everything**: Keep audit trail of all interactions

### Getting Started Checklist

- [ ] Obtain Qualified Electronic Signature (QES)
- [ ] Register organization in CAIS-EOP (test environment)
- [ ] Request API credentials or generate via platform
- [ ] Download OpenAPI specifications from gonext.lol
- [ ] Generate SDK for your programming language
- [ ] Set up authentication flow
- [ ] Test basic API calls (get public tenders)
- [ ] Implement search filters for your business
- [ ] Set up automated monitoring
- [ ] Test complete offer submission workflow
- [ ] Move to production environment

---

**Document Version**: 1.0  
**Last Updated**: February 15, 2026  
**Based on**: gonext.lol documentation and official CAIS-EOP resources  
**Status**: Unofficial comprehensive guide

**Disclaimer**: This documentation is based on reverse-engineered API specifications and public information. Always verify critical details with official CAIS-EOP documentation and the Public Procurement Agency.