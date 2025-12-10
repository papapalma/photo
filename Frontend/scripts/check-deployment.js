#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

class DeploymentChecker {
    constructor() {
        this.issues = [];
        this.warnings = [];
        this.passed = [];
    }

    log(message, type = 'info') {
        const colors = {
            info: '\x1b[36m',    // Cyan
            success: '\x1b[32m', // Green
            warning: '\x1b[33m', // Yellow
            error: '\x1b[31m',   // Red
            reset: '\x1b[0m'     // Reset
        };
        
        console.log(`${colors[type]}${message}${colors.reset}`);
    }

    checkEnvironmentConfiguration() {
        this.log('🔧 Checking Environment Configuration...');

        // Check if .env.production exists
        const envProdPath = path.join(process.cwd(), '.env.production');
        if (fs.existsSync(envProdPath)) {
            this.passed.push('.env.production file exists');
            
            // Check for required environment variables
            const envContent = fs.readFileSync(envProdPath, 'utf8');
            const requiredVars = ['VITE_API_URL'];
            
            for (const varName of requiredVars) {
                if (envContent.includes(`${varName}=`)) {
                    this.passed.push(`${varName} is configured in .env.production`);
                } else {
                    this.issues.push(`${varName} is missing from .env.production`);
                }
            }
            
            // Check if using localhost in production
            if (envContent.includes('localhost') || envContent.includes('127.0.0.1')) {
                this.warnings.push('Environment file contains localhost URLs - update for production');
            }
        } else {
            this.warnings.push('.env.production file does not exist - copy from .env.production template');
        }

        // Check package.json for build script
        const packagePath = path.join(process.cwd(), 'package.json');
        if (fs.existsSync(packagePath)) {
            const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
            if (packageJson.scripts && packageJson.scripts.build) {
                this.passed.push('Build script is configured in package.json');
            } else {
                this.issues.push('Build script is missing from package.json');
            }
        } else {
            this.issues.push('package.json file not found');
        }
    }

    checkBuildConfiguration() {
        this.log('🏗️ Checking Build Configuration...');

        // Check vite.config.ts
        const viteConfigPath = path.join(process.cwd(), 'vite.config.ts');
        if (fs.existsSync(viteConfigPath)) {
            this.passed.push('Vite configuration file exists');
            
            const viteConfig = fs.readFileSync(viteConfigPath, 'utf8');
            
            // Check for production optimizations
            if (viteConfig.includes('minify')) {
                this.passed.push('Minification is configured');
            } else {
                this.warnings.push('Consider enabling minification for production builds');
            }
        } else {
            this.warnings.push('vite.config.ts not found - using default Vite configuration');
        }

        // Check if dist directory exists (previous build)
        const distPath = path.join(process.cwd(), 'dist');
        if (fs.existsSync(distPath)) {
            this.passed.push('Previous build output exists in dist/');
        } else {
            this.warnings.push('No previous build found - run npm run build to test');
        }
    }

    checkDependencies() {
        this.log('📦 Checking Dependencies...');

        // Check node_modules
        const nodeModulesPath = path.join(process.cwd(), 'node_modules');
        if (fs.existsSync(nodeModulesPath)) {
            this.passed.push('Dependencies are installed');
        } else {
            this.issues.push('Dependencies not installed - run npm install');
        }

        // Check for package-lock.json
        const packageLockPath = path.join(process.cwd(), 'package-lock.json');
        if (fs.existsSync(packageLockPath)) {
            this.passed.push('package-lock.json exists for reproducible builds');
        } else {
            this.warnings.push('package-lock.json missing - consider using npm ci for production');
        }

        // Check for vulnerabilities (simplified check)
        const packagePath = path.join(process.cwd(), 'package.json');
        if (fs.existsSync(packagePath)) {
            const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
            if (packageJson.scripts && packageJson.scripts.audit) {
                this.passed.push('Audit script available');
            } else {
                this.warnings.push('Consider adding audit script: "audit": "npm audit"');
            }
        }
    }

    checkSourceCode() {
        this.log('📁 Checking Source Code...');

        // Check for TypeScript files
        const srcPath = path.join(process.cwd(), 'src');
        if (fs.existsSync(srcPath)) {
            this.passed.push('Source directory exists');
            
            // Check for API service configuration
            const apiServicePath = path.join(srcPath, 'services', 'api.ts');
            if (fs.existsSync(apiServicePath)) {
                const apiService = fs.readFileSync(apiServicePath, 'utf8');
                
                if (apiService.includes('import.meta.env')) {
                    this.passed.push('API service uses environment variables');
                } else if (apiService.includes('localhost') || apiService.includes('127.0.0.1')) {
                    this.issues.push('API service contains hardcoded localhost URLs');
                } else {
                    this.warnings.push('Unable to verify API service configuration');
                }
            } else {
                this.warnings.push('API service file not found at expected location');
            }
        } else {
            this.issues.push('Source directory not found');
        }

        // Check for TypeScript configuration
        const tsconfigPath = path.join(process.cwd(), 'tsconfig.json');
        if (fs.existsSync(tsconfigPath)) {
            this.passed.push('TypeScript configuration exists');
        } else {
            this.warnings.push('TypeScript configuration not found');
        }
    }

    checkDeploymentFiles() {
        this.log('🚀 Checking Deployment Files...');

        // Check for common deployment files
        const deploymentFiles = [
            { file: '_redirects', description: 'Netlify redirects file' },
            { file: 'vercel.json', description: 'Vercel configuration' },
            { file: 'netlify.toml', description: 'Netlify configuration' },
            { file: '.github/workflows', description: 'GitHub Actions workflows', isDir: true }
        ];

        let hasDeploymentConfig = false;
        for (const { file, description, isDir } of deploymentFiles) {
            const filePath = path.join(process.cwd(), file);
            if (fs.existsSync(filePath)) {
                if (isDir && fs.statSync(filePath).isDirectory()) {
                    this.passed.push(`${description} directory exists`);
                    hasDeploymentConfig = true;
                } else if (!isDir && fs.statSync(filePath).isFile()) {
                    this.passed.push(`${description} exists`);
                    hasDeploymentConfig = true;
                }
            }
        }

        if (!hasDeploymentConfig) {
            this.warnings.push('No deployment configuration files found - may need platform-specific setup');
        }
    }

    checkSecurityBestPractices() {
        this.log('🔒 Checking Security Best Practices...');

        // Check for .env in .gitignore
        const gitignorePath = path.join(process.cwd(), '.gitignore');
        if (fs.existsSync(gitignorePath)) {
            const gitignore = fs.readFileSync(gitignorePath, 'utf8');
            if (gitignore.includes('.env')) {
                this.passed.push('.env files are ignored by git');
            } else {
                this.warnings.push('Consider adding .env* to .gitignore');
            }
        }

        // Check for potential security issues in package.json
        const packagePath = path.join(process.cwd(), 'package.json');
        if (fs.existsSync(packagePath)) {
            const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
            
            // Check for HTTPS in repository URLs
            if (packageJson.repository && packageJson.repository.url) {
                if (packageJson.repository.url.includes('https://')) {
                    this.passed.push('Repository URL uses HTTPS');
                } else {
                    this.warnings.push('Repository URL should use HTTPS');
                }
            }
        }
    }

    displayResults() {
        console.log('\n');
        
        if (this.passed.length > 0) {
            this.log('✅ Passed Checks:', 'success');
            this.passed.forEach(item => {
                console.log(`  ✓ ${item}`);
            });
            console.log('');
        }

        if (this.warnings.length > 0) {
            this.log('⚠️  Warnings:', 'warning');
            this.warnings.forEach(item => {
                console.log(`  ⚠ ${item}`);
            });
            console.log('');
        }

        if (this.issues.length > 0) {
            this.log('❌ Issues Found:', 'error');
            this.issues.forEach(item => {
                console.log(`  ✗ ${item}`);
            });
            console.log('');
            this.log('❌ Deployment readiness check FAILED. Please fix the issues above.', 'error');
        } else {
            this.log('🎉 Deployment readiness check PASSED!', 'success');
            if (this.warnings.length > 0) {
                this.log('⚠️  Consider addressing the warnings above for optimal production deployment.', 'warning');
            }
        }

        console.log('');
        this.log('Summary:');
        console.log(`  ✓ Passed: ${this.passed.length}`);
        console.log(`  ⚠ Warnings: ${this.warnings.length}`);
        console.log(`  ✗ Issues: ${this.issues.length}`);
    }

    async run() {
        this.log('🚀 Checking Frontend Deployment Readiness...\n');

        this.checkEnvironmentConfiguration();
        this.checkBuildConfiguration();
        this.checkDependencies();
        this.checkSourceCode();
        this.checkDeploymentFiles();
        this.checkSecurityBestPractices();

        this.displayResults();

        return this.issues.length === 0 ? 0 : 1;
    }
}

// Run the checker
if (require.main === module) {
    const checker = new DeploymentChecker();
    checker.run().then(exitCode => {
        process.exit(exitCode);
    }).catch(error => {
        console.error('Error running deployment check:', error);
        process.exit(1);
    });
}

module.exports = DeploymentChecker;