// Framework-free domain + application layer. Must never import React or Next.
// Adapters (`@nexs/core/adapters`) and sample data (`@nexs/core/seed`) are separate entry points
// so client bundles only pull in the domain.
export * from './domain';
export * from './ports';
export * from './services';
